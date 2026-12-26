"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Loader2, TriangleAlert, X } from "lucide-react";
import apiClient from "@/lib/api/client";
import { extractResults } from "@/lib/utils/extractResults";

interface SellerApplication {
  id: string;
  store_name: string;
  user_email: string;
  bio?: string;
  verified: boolean;
  joined_at?: string;
}

function useSellerApplications() {
  return useQuery({
    queryKey: ["admin-sellers"],
    queryFn: async () => {
      const { data } = await apiClient.get("/admin-panel/sellers/");
      return extractResults<SellerApplication>(data);
    },
  });
}

function ApplicationRow({ application }: { application: SellerApplication }) {
  const queryClient = useQueryClient();

  const updateStatus = useMutation({
    mutationFn: () =>
      apiClient.post(`/admin-panel/sellers/${application.id}/${application.verified ? "reject" : "approve"}/`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-sellers"] });
    },
  });



  return (
    <tr className="transition-colors hover:bg-slate-50">
      <td className="px-4 py-3">
        <p className="font-medium text-slate-900">{application.store_name}</p>
        {application.joined_at && (
          <p className="text-xs text-slate-400">
            Applied{" "}
            {new Date(application.joined_at).toLocaleDateString(undefined, {
              month: "short",
              day: "numeric",
              year: "numeric",
            })}
          </p>
        )}
      </td>
      <td className="px-4 py-3 text-slate-600">
        {application.user_email}
      </td>
      <td className="px-4 py-3">
        {application.verified ? "Verified" : "Unverified"}
      </td>
      <td className="px-4 py-3">
        <button className="rounded-md border border-stone-300 px-3 py-2 disabled:opacity-50"
          onClick={() => updateStatus.mutate()} disabled={updateStatus.isPending}>
          {updateStatus.isPending ? "Saving…" : application.verified ? "Remove verification" : "Verify seller"}
        </button>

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
    applications?.filter((a) => !a.verified).length ?? 0;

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
