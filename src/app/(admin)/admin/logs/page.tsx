import { prisma } from "@/lib/prisma";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatIDR, formatDateTime } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminLogsPage() {
  const logs = await prisma.requestLog.findMany({
    orderBy: { createdAt: "desc" },
    take: 200,
    include: {
      user: { select: { name: true, email: true } },
      modelAlias: { select: { slug: true } },
    },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Request Logs</h1>
        <p className="text-muted-foreground">
          Log 200 request terakhir lintas user (termasuk status 402/429/503).
        </p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Log</CardTitle>
        </CardHeader>
        <CardContent>
          {logs.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Belum ada request tercatat.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Waktu</TableHead>
                  <TableHead>User</TableHead>
                  <TableHead>Model</TableHead>
                  <TableHead>Token</TableHead>
                  <TableHead>Latency</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Biaya</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {logs.map((l) => (
                  <TableRow key={l.id}>
                    <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                      {formatDateTime(l.createdAt)}
                    </TableCell>
                    <TableCell>{l.user?.name ?? l.user?.email ?? "—"}</TableCell>
                    <TableCell className="font-mono text-xs">
                      {l.modelAlias?.slug ?? l.endpoint}
                    </TableCell>
                    <TableCell className="tabular-nums text-xs">
                      {l.promptTokens} / {l.completionTokens}
                    </TableCell>
                    <TableCell className="tabular-nums text-xs">
                      {l.latencyMs == null ? "—" : `${l.latencyMs}ms`}
                    </TableCell>
                    <TableCell>
                      <Badge variant={l.statusCode === 200 ? "success" : l.statusCode === 429 ? "warning" : "destructive"}>
                        {l.statusCode}
                      </Badge>
                    </TableCell>
                    <TableCell className="tabular-nums text-xs">
                                          {formatIDR(Number(l.costIdr))}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}