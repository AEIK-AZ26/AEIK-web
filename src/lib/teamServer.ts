import { connectToDatabase } from '@/lib/mongodb';
import { TeamMemberModel } from '@/models/TeamMember';
import { DEFAULT_TEAM, TeamMember, teamSlugValue } from '@/lib/team';

/** `/komanda` səhifəsi üçün dərc olunmuş komanda üzvləri (baza yoxdursa — standart siyahı). */
export async function loadPublicTeam(): Promise<TeamMember[]> {
  try {
    const conn = await connectToDatabase();
    if (!conn) return DEFAULT_TEAM;

    const docs = await TeamMemberModel.find({ status: { $ne: 'draft' } })
      .sort({ order: 1, ts: 1 })
      .lean();

    if (!docs.length) return DEFAULT_TEAM;

    const members = docs.map((doc) => {
      const plain = { ...(doc as unknown as Record<string, unknown>) };
      delete plain._id;
      delete plain.__v;
      const member = plain as unknown as TeamMember;
      if (!member.slug) member.slug = teamSlugValue(member.name);
      return member;
    });

    // Köhnə qeydlərin slug-ı bazada da saxlanılır ki, redaktə zamanı sabit qalsın.
    await Promise.all(
      docs.map((doc) => {
        const plain = doc as unknown as Record<string, unknown>;
        if (plain.slug) return Promise.resolve();
        return TeamMemberModel.updateOne(
          { id: plain.id },
          { $set: { slug: teamSlugValue(String(plain.name || '')) } }
        ).catch(() => undefined);
      })
    );

    return members;
  } catch (error) {
    console.error('Team load error:', error);
    return DEFAULT_TEAM;
  }
}
