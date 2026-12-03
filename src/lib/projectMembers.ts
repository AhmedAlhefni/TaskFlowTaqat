import { Project, ProjectMemberInfo, UserProfile } from "@/src/types";

/**
 * Resolves project members with the current user's latest display name,
 * ensuring any name changes in User Settings immediately reflect across
 * all project member lists, modals, and tabs without waiting for document updates.
 */
export function getEffectiveProjectMembers(
  project: Project,
  currentUser?: UserProfile | null
): ProjectMemberInfo[] {
  if (!project) return [];

  const list: ProjectMemberInfo[] = [];
  const membersMap = project.members || {};

  project.memberIds.forEach((uid) => {
    const info = membersMap[uid];
    const isCurrent = Boolean(
      currentUser &&
        (uid === currentUser.uid ||
          (currentUser.email && info?.email && info.email.toLowerCase().trim() === currentUser.email.toLowerCase().trim()))
    );

    const email = isCurrent ? currentUser?.email || info?.email || "" : info?.email || "";
    const displayName = isCurrent
      ? currentUser?.displayName || info?.displayName || email.split("@")[0] || "User"
      : info?.displayName || (uid === project.ownerId ? "Owner" : email.split("@")[0] || "Member");

    list.push({
      uid,
      email,
      displayName,
      role: uid === project.ownerId ? "owner" : "member",
    });
  });

  return list;
}
