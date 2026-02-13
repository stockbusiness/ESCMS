import { Button } from "@/components/ui/button";
import { HelpCircle } from "lucide-react";

interface ManualHelpButtonProps {
  sectionId: string;
}

export function ManualHelpButton({ sectionId }: ManualHelpButtonProps) {
  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={() => window.open(`/manual#${sectionId}`, "_blank")}
      title="マニュアルを見る"
      data-testid="button-help-manual"
    >
      <HelpCircle className="h-4 w-4" />
    </Button>
  );
}
