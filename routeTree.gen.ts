// Lovable Cloud (Supabase) backed API.
// Public surface kept identical to the previous mock so existing pages continue to work.
import { supabase } from "@/integrations/supabase/client";

export type ApiResponse<T = unknown> = { ok: boolean; data?: T; error?: string };

export type UserDTO = {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string | null;
  bio?: string | null;
  isAdmin?: boolean;
};

export type ClassItem = {
  id: string;
  courseId: string;
  subjectId: string;
  title: string;
  youtubeUrl: string;
  notes?: string;
  pdfUrl?: string;
  pdfs?: string[];
  examUrl?: string;
  completed: boolean;
  createdAt: string;
};

export type LeaderRow = { userId: string; name: string; completed: number; total: number };

export type ProgressDTO = {
  total: number;
  completed: number;
  byCourse: Record<string, { total: number; completed: number }>;
};

type DbClass = {
  id: string;
  user_id: string;
  course_id: string;
  subject_id: string;
  title: string;
  youtube_url: string;
  notes: string;
  pdfs: string[];
  exam_url: string;
  completed: boolean;
  created_at: string;
};

const ok = <T>(data?: T): ApiResponse<T> => ({ ok: true, data });
const fail = (error: string): ApiResponse<never> => ({ ok: false, error });

function toClass(r: DbClass): ClassItem {
  return {
    id: r.id,
    courseId: r.course_id,
    subjectId: r.subject_id,
    title: r.title,
    youtubeUrl: r.youtube_url,
    notes: r.notes || "",
    pdfs: r.pdfs || [],
    examUrl: r.exam_url || "",
    completed: !!r.completed,
    createdAt: r.created_at,
  };
}

export const api = {
  // ---------- Classes ----------
  async listClasses(p: { userId: string; courseId: string; subjectId: string }): Promise<ApiResponse<ClassItem[]>> {
    const { data, error } = await supabase
      .from("classes")
      .select("*")
      .eq("user_id", p.userId)
      .eq("course_id", p.courseId)
      .eq("subject_id", p.subjectId)
      .order("created_at", { ascending: true });
    if (error) return fail(error.message);
    return ok((data as DbClass[]).map(toClass));
  },

  async addClass(p: {
    userId: string;
    courseId: string;
    subjectId: string;
    title: string;
    youtubeUrl: string;
    notes?: string;
    pdfs?: string[];
    examUrl?: string;
  }): Promise<ApiResponse<ClassItem>> {
    const { data, error } = await supabase
      .from("classes")
      .insert({
        user_id: p.userId,
        course_id: p.courseId,
        subject_id: p.subjectId,
        title: p.title,
        youtube_url: p.youtubeUrl,
        notes: p.notes || "",
        pdfs: (p.pdfs || []).filter(Boolean),
        exam_url: p.examUrl || "",
      })
      .select("*")
      .single();
    if (error) return fail(error.message);
    return ok(toClass(data as DbClass));
  },

  async updateClass(p: {
    id: string;
    userId: string;
    title?: string;
    youtubeUrl?: string;
    notes?: string;
    pdfs?: string[];
    examUrl?: string;
  }): Promise<ApiResponse<ClassItem>> {
    const patch: {
      title?: string;
      youtube_url?: string;
      notes?: string;
      pdfs?: string[];
      exam_url?: string;
    } = {};
    if (p.title !== undefined) patch.title = p.title;
    if (p.youtubeUrl !== undefined) patch.youtube_url = p.youtubeUrl;
    if (p.notes !== undefined) patch.notes = p.notes;
    if (p.pdfs !== undefined) patch.pdfs = p.pdfs.filter(Boolean);
    if (p.examUrl !== undefined) patch.exam_url = p.examUrl;
    const { data, error } = await supabase
      .from("classes")
      .update(patch)
      .eq("id", p.id)
      .eq("user_id", p.userId)
      .select("*")
      .single();
    if (error) return fail(error.message);
    return ok(toClass(data as DbClass));
  },

  async deleteClass(p: { id: string; userId: string }): Promise<ApiResponse> {
    const { error } = await supabase.from("classes").delete().eq("id", p.id).eq("user_id", p.userId);
    if (error) return fail(error.message);
    return ok();
  },

  async toggleComplete(p: { id: string; userId: string; completed: boolean }): Promise<ApiResponse> {
    const { error } = await supabase
      .from("classes")
      .update({ completed: p.completed })
      .eq("id", p.id)
      .eq("user_id", p.userId);
    if (error) return fail(error.message);
    return ok();
  },

  // ---------- Enrollments ----------
  async enroll(p: { userId: string; courseId: string }): Promise<ApiResponse> {
    const { error } = await supabase
      .from("enrollments")
      .upsert({ user_id: p.userId, course_id: p.courseId }, { onConflict: "user_id,course_id" });
    if (error) return fail(error.message);
    return ok();
  },

  async myEnrollments(userId: string): Promise<ApiResponse<string[]>> {
    const { data, error } = await supabase.from("enrollments").select("course_id").eq("user_id", userId);
    if (error) return fail(error.message);
    return ok((data || []).map((r) => r.course_id));
  },

  // ---------- Progress (current user) ----------
  async progress(userId: string): Promise<ApiResponse<ProgressDTO>> {
    const { data, error } = await supabase
      .from("classes")
      .select("course_id, completed")
      .eq("user_id", userId);
    if (error) return fail(error.message);
    const list = (data || []) as { course_id: string; completed: boolean }[];
    const byCourse: Record<string, { total: number; completed: number }> = {};
    for (const c of list) {
      byCourse[c.course_id] ||= { total: 0, completed: 0 };
      byCourse[c.course_id].total++;
      if (c.completed) byCourse[c.course_id].completed++;
    }
    return ok({
      total: list.length,
      completed: list.filter((c) => c.completed).length,
      byCourse,
    });
  },

  // ---------- Leaderboard ----------
  async leaderboard(): Promise<ApiResponse<LeaderRow[]>> {
    const [profilesRes, classesRes] = await Promise.all([
      supabase.from("profiles").select("id, name"),
      supabase.from("classes").select("user_id, completed"),
    ]);
    if (profilesRes.error) return fail(profilesRes.error.message);
    if (classesRes.error) return fail(classesRes.error.message);
    const profiles = (profilesRes.data || []) as { id: string; name: string }[];
    const classes = (classesRes.data || []) as { user_id: string; completed: boolean }[];
    const map = new Map<string, { total: number; completed: number }>();
    for (const c of classes) {
      const m = map.get(c.user_id) || { total: 0, completed: 0 };
      m.total++;
      if (c.completed) m.completed++;
      map.set(c.user_id, m);
    }
    const rows: LeaderRow[] = profiles
      .map((p) => {
        const s = map.get(p.id) || { total: 0, completed: 0 };
        return { userId: p.id, name: p.name || "User", completed: s.completed, total: s.total };
      })
      .sort((a, b) => b.completed - a.completed || b.total - a.total);
    return ok(rows);
  },

  // ---------- Profile ----------
  async updateProfile(p: { userId: string; name?: string; avatarUrl?: string | null; bio?: string | null }) {
    const patch: { name?: string; avatar_url?: string | null; bio?: string | null } = {};
    if (p.name !== undefined) patch.name = p.name;
    if (p.avatarUrl !== undefined) patch.avatar_url = p.avatarUrl;
    if (p.bio !== undefined) patch.bio = p.bio;
    const { error } = await supabase.from("profiles").update(patch).eq("id", p.userId);
    if (error) return fail(error.message);
    return ok();
  },
};
