export type Severity = "low" | "moderate" | "urgent";

export interface Step {
  text: string;
}

export interface Diagnosis {
  issueTitle: string;
  description: string;
  severity: Severity;
  trade: string;
  steps: Step[];
}

export interface Provider {
  id: string;
  name: string;
  rating: number | null;
  reviewCount: number | null;
  price: string | null;
  distance: number | null;
  phone: string | null;
  url: string | null;
  isClosed: boolean | null;
}
