import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CreditPlansTable } from "@/components/admin/credit-plans-table";

export default function CreditPlansPage() {
  return <div className="space-y-6"><div><h1 className="text-2xl font-semibold">Credit Plans</h1><p className="text-muted-foreground">Atur harga, detail, dan jumlah token setiap paket top-up.</p></div><Card><CardHeader><CardTitle>Daftar Plan</CardTitle></CardHeader><CardContent><CreditPlansTable /></CardContent></Card></div>;
}