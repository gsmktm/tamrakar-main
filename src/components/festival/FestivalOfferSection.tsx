import { FestivalBanner } from "./FestivalBanner";
export type FestivalOfferSectionProps = {
  placement: string;
  className?: string;
  limit?: number;
  variant?: "hero" | "mid" | "compact" | "sticky";
};
export function FestivalOfferSection(props: FestivalOfferSectionProps) {
  return <FestivalBanner {...props} />;
}
export default FestivalOfferSection;
