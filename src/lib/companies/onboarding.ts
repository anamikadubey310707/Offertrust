import { z } from "zod";
import type { ServerGateways } from "@/lib/adapters/firebase/types";
import type { ServiceEnv } from "@/lib/http/handler";
import {
  AppError,
  ErrorCode,
  NotFoundError,
  ForbiddenError,
  ConflictError,
} from "@/lib/errors";
import { hasPermission } from "@/lib/auth/rbac";
import type { AuthenticatedContext } from "@/lib/auth/session";
import {
  applyCompanySchema,
  type CompanyRecord,
} from "@/types/company";
import { createNodeDnsResolver } from "@/lib/adapters/dns";

// ---------------------------------------------------------------------------
// handleListCompanies
// ---------------------------------------------------------------------------
const listCompaniesQuerySchema = z.object({
  status: z
    .enum(["pending", "approved", "rejected", "suspended"])
    .optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export type ListCompaniesQuery = z.infer<typeof listCompaniesQuerySchema>;

export async function handleListCompanies(
  ctx: AuthenticatedContext,
  query: Record<string, string>,
  gateways: ServerGateways,
  _env: ServiceEnv,
): Promise<{ companies: CompanyRecord[]; total: number }> {
  if (!hasPermission(ctx.user.role, "companies:list")) {
    throw new ForbiddenError("Insufficient permissions to list companies");
  }

  const parsed = listCompaniesQuerySchema.safeParse(query);
  if (!parsed.success) {
    throw new AppError("Invalid query parameters", ErrorCode.VALIDATION_ERROR, 400);
  }

  const { status, page, limit } = parsed.data;
  const offset = (page - 1) * limit;

  const result = await gateways.companies.listCompanies({ status, limit, offset });
  return result;
}

// ---------------------------------------------------------------------------
// handleApplyCompany
// ---------------------------------------------------------------------------
export async function handleApplyCompany(
  ctx: AuthenticatedContext,
  body: unknown,
  gateways: ServerGateways,
  _env: ServiceEnv,
): Promise<{ company: CompanyRecord }> {
  if (!hasPermission(ctx.user.role, "companies:apply")) {
    throw new ForbiddenError("Only company_admin role can apply for a company");
  }

  const parsed = applyCompanySchema.safeParse(body);
  if (!parsed.success) {
    throw new AppError(
      "Invalid company application",
      ErrorCode.VALIDATION_ERROR,
      400,
      parsed.error.flatten(),
    );
  }

  // Check for duplicate domain
  const existing = await gateways.companies.findCompanyByDomain(parsed.data.domain);
  if (existing) {
    throw new ConflictError(
      `A company with domain ${parsed.data.domain} already exists`,
    );
  }

  const company = await gateways.companies.createCompany({
    ...parsed.data,
    adminUid: ctx.user.uid,
    status: "pending",
    domainVerified: false,
  });

  return { company };
}

// ---------------------------------------------------------------------------
// handleVerifyCompanyDomain
// ---------------------------------------------------------------------------
const verifyDomainBodySchema = z.object({
  txtRecord: z.string().min(10).max(500),
});

export async function handleVerifyCompanyDomain(
  ctx: AuthenticatedContext,
  companyId: string,
  body: unknown,
  gateways: ServerGateways,
  env: ServiceEnv,
): Promise<{ verified: boolean; message: string }> {
  if (!hasPermission(ctx.user.role, "companies:verify-domain")) {
    throw new ForbiddenError("Insufficient permissions to verify company domain");
  }

  const company = await gateways.companies.getCompanyById(companyId);
  if (!company) {
    throw new NotFoundError("Company not found");
  }

  if (company.adminUid !== ctx.user.uid && ctx.user.role !== "platform_admin") {
    throw new ForbiddenError("You are not the admin of this company");
  }

  const parsed = verifyDomainBodySchema.safeParse(body);
  if (!parsed.success) {
    throw new AppError("Invalid request body", ErrorCode.VALIDATION_ERROR, 400);
  }

  const resolver = createNodeDnsResolver();
  const expectedRecord = `offertrust-verify=${parsed.data.txtRecord}`;

  let dnsRecords: string[] = [];
  try {
    dnsRecords = await resolver.resolveTxt(company.domain);
  } catch {
    // DNS lookup failed — domain not verified
  }

  const verified = dnsRecords.some((r) => r.includes(expectedRecord));

  if (verified) {
    await gateways.companies.updateCompany(companyId, { domainVerified: true });
  }

  return {
    verified,
    message: verified
      ? "Domain verified successfully"
      : `TXT record not found. Add: ${expectedRecord}`,
  };
}

// ---------------------------------------------------------------------------
// handleGetHrWorkspace
// ---------------------------------------------------------------------------
export async function handleGetHrWorkspace(
  ctx: AuthenticatedContext,
  gateways: ServerGateways,
  _env: ServiceEnv,
): Promise<{ company: CompanyRecord; memberCount: number }> {
  if (!hasPermission(ctx.user.role, "hr:workspace:read")) {
    throw new ForbiddenError("Only HR members can access the workspace");
  }

  if (!ctx.user.companyId) {
    throw new AppError(
      "You are not associated with a company",
      ErrorCode.FORBIDDEN,
      403,
    );
  }

  const company = await gateways.companies.getCompanyById(ctx.user.companyId);
  if (!company) {
    throw new NotFoundError("Company not found");
  }

  const memberCount = await gateways.companies.getCompanyMemberCount(ctx.user.companyId);
  return { company, memberCount };
}
