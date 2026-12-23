"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Loader2, TriangleAlert, X } from "lucide-react";
import apiClient from "@/lib/api/client";
import { extractResults } from "@/lib/utils/extractResults";

// Not part of the shared Phase 1 types (those only cover the ApplySeller
// request payload) — this is the admin-facing record shape for a seller
// application. Confirm field names against your `SellerApplicationSerializer`.
type SellerApplicationStatus = "PENDING" | "APPROVED" | "REJECTED";

interface SellerApplication {
  id: string;
  store_name: string;
  applicant_email: string;
  bio?: string;
  status: SellerApplicationStatus;
  created_at?: string;
}

const STATUS_STYLES: Record<SellerApplicationStatus, string> = {
  PENDING: "bg-amber-50 text-amber-700 ring-amber-200",
  APPROVED: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  REJECTED: "bg-rose-50 text-rose-600 ring-rose-200",
};

function StatusPill({ status }: { status: SellerApplicationStatus }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${STATUS_STYLES[status]}`}
    >
      {status.charAt(0) + status.slice(1).toLowerCase()}
    </span>
  );
}

function useSellerApplications() {
  return useQuery({
    queryKey: ["admin-sellers"],
    queryFn: async () => {
      const { data } = await apiClient.get("/admin/sellers/");
      return extractResults<SellerApplication>(data);
    },
  });
}

function ApplicationRow({ application }: { application: SellerApplication }) {
  const queryClient = useQueryClient();

  const updateStatus = useMutation({
    mutationFn: (status: SellerApplicationStatus) =>
      apiClient.patch(`/admin/sellers/${application.id}/`, { status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-sellers"] });
    },
  });

  const isPending = application.status === "PENDING";

  return (
    <tr className="transition-colors hover:bg-slate-50">
      <td className="px-4 py-3">
        <p className="font-medium text-slate-900">{application.store_name}</p>
        {application.created_at && (
          <p className="text-xs text-slate-400">
            Applied{" "}
            {new Date(application.created_at).toLocaleDateString(undefined, {
              month: "short",
              day: "numeric",
              year: "numeric",
            })}
          </p>
        )}
      </td>
      <td className="px-4 py-3 text-slate-600">
        {application.applicant_email}
      </td>
      <td className="px-4 py-3">
        <StatusPill status={application.status} />
      </td>
      <td className="px-4 py-3">
        {isPending ? (
          <div className="flex items-center gap-2">
            <button
              onClick={() => updateStatus.mutate("APPROVED")}
              disabled={updateStatus.isPending}
              className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {updateStatus.isPending &&
              updateStatus.variables === "APPROVED" ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Check className="h-3.5 w-3.5" />
              )}
              Approve
            </button>
            <button
              onClick={() => updateStatus.mutate("REJECTED")}
              disabled={updateStatus.isPending}
              className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 shadow-sm transition-colors hover:bg-rose-50 hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {updateStatus.isPending &&
              updateStatus.variables === "REJECTED" ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <X className="h-3.5 w-3.5" />
              )}
              Reject
            </button>
          </div>
        ) : (
          <span className="text-xs text-slate-400">No action needed</span>
        )}

        {updateStatus.isError && (
          <p className="mt-1 text-xs text-rose-600">
            Couldn't update status. Try again.
          </p>
        )}
      </td>
    </tr>
  );
}

export default function AdminSellerApprovalsPage() {
  const { data: applications, isLoading, isError } = useSellerApplications();
  const pendingCount =
    applications?.filter((a) => a.status === "PENDING").length ?? 0;

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900">
          Seller applications
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          {pendingCount > 0
            ? `${pendingCount} application${pendingCount === 1 ? "" : "s"} awaiting review.`
            : "All caught up — no applications waiting on you."}
        </p>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        {isLoading && (
          <div className="flex items-center gap-2 p-6 text-sm text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin" />
            Loading applications…
          </div>
        )}

        {isError && (
          <div className="flex items-center gap-2 p-6 text-sm text-rose-700">
            <TriangleAlert className="h-4 w-4" />
            Couldn't load seller applications right now.
          </div>
        )}

        {!isLoading && !isError && applications?.length === 0 && (
          <div className="p-10 text-center">
            <p className="font-semibold text-slate-900">
              No seller applications yet
            </p>
            <p className="mt-1 text-sm text-slate-500">
              New applications will show up here for review.
            </p>
          </div>
        )}

        {!isLoading && !isError && applications && applications.length > 0 && (
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-100 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3 font-medium">Store name</th>
                <th className="px-4 py-3 font-medium">Applicant email</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {applications.map((application) => (
                <ApplicationRow
                  key={application.id}
                  application={application}
                />
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
