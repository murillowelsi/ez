import { AthleteNotes } from "@/components/admin/AthleteNotes";
import { PainHistory } from "@/components/athlete/PainHistory";
import { Card, CardContent } from "@/components/ui/card";
import { useLanguage } from "@/contexts/LanguageContext";
import { Lock } from "lucide-react";

/** The coach's private notes, next to the pain history shared with the athlete */
const AthleteRecord = ({ athleteId }: { athleteId: string }) => {
  const { t } = useLanguage();
  const tr = t.admin.athletes.record;

  return (
    <div className="grid gap-4 md:h-full md:min-h-0 md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] md:gap-3">
      <Card className="border-border/50 md:min-h-0">
        <CardContent className="space-y-3 p-4 md:flex md:h-full md:flex-col">
          <div>
            <h3 className="text-base font-semibold">{tr.notesTitle}</h3>
            <p className="flex items-center gap-1 text-xs text-muted-foreground">
              <Lock className="h-3 w-3 shrink-0" aria-hidden />
              {tr.private}
            </p>
          </div>
          <AthleteNotes athleteId={athleteId} />
        </CardContent>
      </Card>
      <PainHistory athleteId={athleteId} className="md:min-h-0" />
    </div>
  );
};

export default AthleteRecord;
