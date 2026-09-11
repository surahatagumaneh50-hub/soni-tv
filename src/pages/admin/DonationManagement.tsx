import { useState, useEffect } from "react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { Heart, Download, TrendingUp, Users, DollarSign } from "lucide-react";

// Page title displayed at the top
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

interface Donation {
  id: string;
  amount: number;
  currency: string;
  donor_email: string | null;
  donor_name: string | null;
  status: string;
  created_at: string;
  user_id: string | null;
}

const DonationManagement = () => {
  const [donations, setDonations] = useState<Donation[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDonations();
  }, []);

  const fetchDonations = async () => {
    const { data, error } = await supabase
      .from("donations")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      toast.error("Failed to load donations");
    } else {
      setDonations((data as Donation[]) || []);
    }
    setLoading(false);
  };

  const completedDonations = donations.filter((d) => d.status === "completed");
  const totalAmount = completedDonations.reduce((sum, d) => sum + d.amount, 0);
  const uniqueDonors = new Set(completedDonations.map((d) => d.donor_email || d.user_id)).size;
  const avgDonation = completedDonations.length > 0 ? totalAmount / completedDonations.length : 0;

  const exportCSV = () => {
    const headers = "Date,Name,Email,Amount,Currency,Status\n";
    const rows = donations
      .map(
        (d) =>
          `${new Date(d.created_at).toLocaleDateString()},${d.donor_name || "Anonymous"},${d.donor_email || "N/A"},€${(d.amount / 100).toFixed(2)},${d.currency},${d.status}`
      )
      .join("\n");
    const blob = new Blob([headers + rows], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `donations-${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Donations exported!");
  };

  return (
    <AdminLayout>
      <h2 className="text-2xl font-bold text-foreground mb-6 flex items-center gap-2">
        <Heart className="w-6 h-6 text-destructive" />
        Donation Management
      </h2>
      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {[
          {
            label: "Total Donations",
            value: `€${(totalAmount / 100).toFixed(2)}`,
            icon: DollarSign,
            color: "text-green-500",
          },
          {
            label: "Completed Donations",
            value: completedDonations.length,
            icon: TrendingUp,
            color: "text-primary",
          },
          {
            label: "Unique Donors",
            value: uniqueDonors,
            icon: Users,
            color: "text-blue-500",
          },
          {
            label: "Average Donation",
            value: `€${(avgDonation / 100).toFixed(2)}`,
            icon: Heart,
            color: "text-destructive",
          },
        ].map((stat) => (
          <div key={stat.label} className="rounded-xl border border-border bg-card p-4">
            <div className="flex items-center gap-3">
              <stat.icon className={`w-8 h-8 ${stat.color}`} />
              <div>
                <p className="text-xs text-muted-foreground">{stat.label}</p>
                <p className="text-xl font-bold text-foreground">{stat.value}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Actions */}
      <div className="flex justify-end mb-4">
        <Button variant="outline" size="sm" className="gap-2" onClick={exportCSV}>
          <Download className="w-4 h-4" />
          Export CSV
        </Button>
      </div>

      {/* Donations Table */}
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/50">
                <th className="text-left p-3 font-medium text-muted-foreground">Date</th>
                <th className="text-left p-3 font-medium text-muted-foreground">Donor</th>
                <th className="text-left p-3 font-medium text-muted-foreground">Email</th>
                <th className="text-right p-3 font-medium text-muted-foreground">Amount</th>
                <th className="text-center p-3 font-medium text-muted-foreground">Status</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-muted-foreground">
                    Loading...
                  </td>
                </tr>
              ) : donations.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-muted-foreground">
                    No donations yet
                  </td>
                </tr>
              ) : (
                donations.map((d) => (
                  <tr key={d.id} className="border-b border-border last:border-0 hover:bg-muted/30">
                    <td className="p-3 text-foreground">
                      {new Date(d.created_at).toLocaleDateString()}
                    </td>
                    <td className="p-3 text-foreground">{d.donor_name || "Anonymous"}</td>
                    <td className="p-3 text-muted-foreground">{d.donor_email || "—"}</td>
                    <td className="p-3 text-right font-semibold text-foreground">
                      €{(d.amount / 100).toFixed(2)}
                    </td>
                    <td className="p-3 text-center">
                      <span
                        className={`px-2 py-1 rounded-full text-xs font-medium ${
                          d.status === "completed"
                            ? "bg-green-500/10 text-green-500"
                            : d.status === "pending"
                            ? "bg-yellow-500/10 text-yellow-500"
                            : "bg-destructive/10 text-destructive"
                        }`}
                      >
                        {d.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </AdminLayout>
  );
};

export default DonationManagement;
