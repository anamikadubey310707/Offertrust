import type { OfferCurrency, OfferLifecycleStatus, OfferVerdict, VerificationStatus } from "@/types/offer";

export interface TransparencyBenchmarkGroup {
  companyName: string;
  roleTitle: string;
  currency: OfferCurrency;
  verifiedCount: number;
  kAnonymousSuppressed: boolean;
  minCtc: number | null;
  medianCtc: number | null;
  p75Ctc: number | null;
  maxCtc: number | null;
  avgFixedPct: number | null;
  acceptanceRatePct: number | null;
}

export interface CandidateComparisonItem {
  offerId: string;
  uniqueOfferId: string;
  companyName: string;
  roleTitle: string;
  currency: OfferCurrency;
  fixedCtc: number | null;
  variableCtc: number | null;
  equityAnnualized: number | null;
  totalCtc: number | null;
  verdict: OfferVerdict;
  verificationStatus: VerificationStatus;
  lifecycleStatus: OfferLifecycleStatus;
  marketMedianCtc: number | null;
  deltaFromMedianPct: number | null;
}

export interface CoordinatorPlacementSummary {
  totalOffersTracked: number;
  verifiedCompanyCount: number;
  verdictBreakdown: Record<OfferVerdict, number>;
  verificationStatusBreakdown: Record<VerificationStatus, number>;
  lifecycleBreakdown: Record<OfferLifecycleStatus, number>;
  fraudReportsOpenCount: number;
  activeBlacklistCount: number;
  topCompanyBenchmarks: TransparencyBenchmarkGroup[];
}
