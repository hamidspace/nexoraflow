import { AppShell, type ShellUser, type ShellWorkspace } from "@/components/app-shell";
import { loadWorkspace } from "@/lib/api/server";
import { demoUser, demoWorkspace } from "@/lib/demo/data";

/**
 * Workspace shell.
 *
 * The route group keeps URLs clean (/dashboard, /inbox) while sharing one
 * chrome. When a session cookie is present the shell renders the signed-in
 * workspace and user; otherwise it renders the demo workspace so the preview
 * build stays reachable without credentials.
 */

// Session cookies make every route in this group request-scoped.
export const dynamic = "force-dynamic";

export default async function WorkspaceLayout({ children }: { children: React.ReactNode }) {
  const session = await loadWorkspace();
  const live = session.live && session.workspace !== null;

  const workspace: ShellWorkspace = live && session.workspace
    ? {
        name: session.workspace.name,
        plan: session.workspace.plan,
        whatsappNumber: "WhatsApp Cloud API",
        qualityRating: "HIGH",
      }
    : {
        name: demoWorkspace.name,
        plan: demoWorkspace.plan,
        whatsappNumber: demoWorkspace.whatsappNumber,
        qualityRating: demoWorkspace.qualityRating,
      };

  const user: ShellUser = live && session.user
    ? { name: session.user.name, role: session.user.role }
    : { name: demoUser.name, role: demoUser.role };

  return (
    <AppShell workspace={workspace} user={user} live={live}>
      {children}
    </AppShell>
  );
}
