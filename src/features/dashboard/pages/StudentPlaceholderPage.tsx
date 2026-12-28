import { GraduationCap } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';

export function StudentPlaceholderPage() {
  return (
    <Card>
      <CardContent className="flex flex-col items-center py-12 text-center">
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-accent/10 text-accent">
          <GraduationCap className="h-6 w-6" />
        </div>
        <Badge variant="accent" className="mb-2">
          Level 1 Foundation
        </Badge>
        <h1 className="text-xl font-semibold text-foreground">
          Student Admission Portal
        </h1>
        <p className="mt-2 max-w-lg text-sm text-foreground-muted">
          Your student account is active. Application submission, qualifying
          marks entry, course preferences, and allotment tracking will open in
          Level 4 onward.
        </p>
      </CardContent>
    </Card>
  );
}
