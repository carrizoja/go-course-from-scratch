import { useEffect, useState } from 'react';

interface MeUser {
  id: string;
  name?: string;
  avatarUrl?: string;
  githubLogin?: string;
}

export default function HeaderAuth() {
  const [user, setUser] = useState<MeUser | null | undefined>(undefined);

  useEffect(() => {
    let alive = true;
    fetch('/api/me')
      .then((r) => (r.ok ? r.json() : { user: null }))
      .then((d) => alive && setUser(d.user ?? null))
      .catch(() => alive && setUser(null));
    return () => {
      alive = false;
    };
  }, []);

  if (user === undefined) return <span className="text-sm opacity-70">…</span>;

  if (!user) {
    return (
      <a
        href="/auth/signin"
        className="rounded bg-brand px-3 py-1.5 text-sm font-semibold text-white hover:bg-brand-dark"
      >
        Sign in with GitHub
      </a>
    );
  }

  return (
    <span className="flex items-center gap-2 text-sm">
      {user.avatarUrl ? (
        <img src={user.avatarUrl} alt="" className="h-7 w-7 rounded-full" width="28" height="28" />
      ) : null}
      <span className="font-medium">{user.name ?? user.githubLogin ?? 'Learner'}</span>
      <form method="POST" action="/api/auth/signout" className="inline">
        <button
          type="submit"
          className="rounded border border-current px-2 py-1 text-xs font-semibold hover:opacity-80"
        >
          Sign out
        </button>
      </form>
    </span>
  );
}
