"use client";

import { useEffect, useMemo, useState } from "react";
import { getSupabase } from "@/lib/supabase";
import type { User } from "@supabase/supabase-js";

type Profile = {
  id: string;
  display_name: string;
  pseudonym: string;
  photo_url: string | null;
  approved: boolean;
};

type Category = {
  id: number;
  name: string;
  group_name: string;
  position: number;
};

type PodiumRow = {
  id: number;
  category_id: number;
  rank: number;
  nominee_id: string;
  nominee2_id: string | null;
  votes_count: number;
  percentage: number;
  revealed_at: string;
  categories: { name: string } | null;
  profiles: Profile | null;
  profiles2: Profile | null;
};

type Ranking = {
  nominee_id: string;
  nominee2_id: string | null;
  total: number;
  percentage: number;
  rank: number;
  is_tied: boolean;
};

const supabase = getSupabase();

export default function Home() {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [members, setMembers] = useState<Profile[]>([]);
  const [podium, setPodium] = useState<PodiumRow[]>([]);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [ranking, setRanking] = useState<Ranking[]>([]);
  const [tiebreak, setTiebreak] = useState<string[]>([]);
  const [shown, setShown] = useState<Record<number, number>>({});
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [pseudonym, setPseudonym] = useState("");
  const [mode, setMode] = useState<"login" | "signup">("signup");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [tab, setTab] = useState<"categories" | "ceremony" | "admin">("categories");
  const [isAdmin, setIsAdmin] = useState(false);
  const [eventDate, setEventDate] = useState("");
  const [eventOpen, setEventOpen] = useState(false);
  const [adminCategory, setAdminCategory] = useState<number | "">("");
  const [myVotes, setMyVotes] = useState<number[]>([]);
  const [selections, setSelections] = useState<Record<number, string>>({});
  const [duoSelections, setDuoSelections] = useState<Record<number, [string, string]>>({});

  async function loadData(currentUser: User) {
    const [p, c, w, a, e, v] = await Promise.all([
      supabase.from("profiles")
        .select("id,display_name,pseudonym,photo_url,approved")
        .eq("id", currentUser.id)
        .maybeSingle(),

      supabase.from("categories")
        .select("id,name,group_name,position")
        .order("position"),

      supabase.from("podium")
        .select(`
          id,category_id,rank,nominee_id,nominee2_id,
          votes_count,percentage,revealed_at,
          categories(name),
          profiles!podium_nominee_id_fkey(id,display_name,pseudonym,photo_url,approved),
          profiles2:profiles!podium_nominee2_id_fkey(id,display_name,pseudonym,photo_url,approved)
        `)
        .eq("revealed", true)
        .order("revealed_at", { ascending: false })
        .order("rank"),

      supabase.from("admin_users")
        .select("user_id")
        .eq("user_id", currentUser.id)
        .maybeSingle(),

      supabase.from("event_settings")
        .select("scheduled_at,ceremony_open")
        .eq("id", 1)
        .maybeSingle(),

      supabase.from("votes")
        .select("category_id")
        .eq("voter_id", currentUser.id)
    ]);

    if (p.error) setMessage(p.error.message);
    if (c.error) setMessage(c.error.message);
    if (w.error) setMessage(w.error.message);
    if (v.error) setMessage(v.error.message);

    const admin = !!a.data;

    const { data: memberRows, error: memberError } = admin
      ? await supabase.from("profiles")
          .select("id,display_name,pseudonym,photo_url,approved")
          .order("display_name")
      : await supabase.from("profiles")
          .select("id,display_name,pseudonym,photo_url,approved")
          .eq("approved", true)
          .order("display_name");

    if (memberError) setMessage(memberError.message);

    if (p.data) setProfile(p.data as Profile);
    if (c.data) setCategories(c.data as Category[]);
    if (memberRows) setMembers(memberRows as Profile[]);
    if (w.data) setPodium(w.data as unknown as PodiumRow[]);
    if (v.data) setMyVotes(v.data.map((row: any) => Number(row.category_id)));

    setIsAdmin(admin);

    if (e.data) {
      setEventDate(
        e.data.scheduled_at
          ? new Date(e.data.scheduled_at).toISOString().slice(0, 16)
          : ""
      );
      setEventOpen(!!e.data.ceremony_open);
    }
  }

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      setUser(data.user);
      if (data.user) loadData(data.user);
    });

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setUser(session?.user ?? null);

        if (session?.user) {
          loadData(session.user);
        } else {
          setProfile(null);
          setIsAdmin(false);
          setMembers([]);
          setMyVotes([]);
          setPodium([]);
        }
      }
    );

    return () => listener.subscription.unsubscribe();
  }, []);

  const grouped = useMemo(
    () =>
      categories.reduce((acc, c) => {
        (acc[c.group_name] ||= []).push(c);
        return acc;
      }, {} as Record<string, Category[]>),
    [categories]
  );

  const podiumByCat = useMemo(() => {
    const m: Record<number, PodiumRow[]> = {};

    podium.forEach((r) => {
      (m[r.category_id] ||= []).push(r);
    });

    return Object.entries(m).map(
      ([k, v]) =>
        [Number(k), v.sort((a, b) => a.rank - b.rank)] as [
          number,
          PodiumRow[]
        ]
    );
  }, [podium]);

  function isDuo(cat: Category) {
    return /meilleur\s+duo/i.test(cat.name);
  }

  async function authenticate() {
    setBusy(true);
    setMessage("");

    try {
      if (mode === "signup") {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              display_name: displayName.trim(),
              pseudonym: pseudonym.trim()
            }
          }
        });

        if (error) throw error;

        setMessage(
          "Inscription envoyée. Vérifie ton e-mail. Ton profil attend la validation de l’administrateur."
        );
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password
        });

        if (error) throw error;

        setMessage("Connexion réussie.");
      }
    } catch (e: any) {
      setMessage(e.message || "Une erreur est survenue.");
    } finally {
      setBusy(false);
    }
  }

  async function castVote(category: Category) {
    if (!user || !profile) return;

    if (!profile.approved) {
      setMessage("Ton inscription doit d'abord être approuvée.");
      return;
    }

    if (!eventOpen) {
      setMessage("Les votes ne sont pas encore ouverts.");
      return;
    }

    if (myVotes.includes(category.id)) {
      setMessage("Tu as déjà voté dans cette catégorie.");
      return;
    }

    const duo = isDuo(category);
    const first = duo
      ? duoSelections[category.id]?.[0]
      : selections[category.id];
    const second = duo ? duoSelections[category.id]?.[1] : null;

    if (!first || (duo && !second)) {
      setMessage(
        duo
          ? "Choisis les deux membres du duo."
          : "Choisis un candidat."
      );
      return;
    }

    if (duo && first === second) {
      setMessage("Les deux membres du duo doivent être différents.");
      return;
    }

    const validIds = members
      .filter((m) => m.approved)
      .map((m) => m.id);

    if (!validIds.includes(first) || (second && !validIds.includes(second))) {
      setMessage("Un des candidats sélectionnés n'est pas disponible.");
      return;
    }

    setBusy(true);
    setMessage("");

    const { error } = await supabase.from("votes").insert({
      voter_id: user.id,
      category_id: category.id,
      nominee_id: first,
      nominee2_id: second
    });

    if (error) {
      setMessage(
        error.code === "23505"
          ? "Tu as déjà voté dans cette catégorie."
          : error.message
      );
    } else {
      setMyVotes((old) => [...old, category.id]);
      setMessage("Ton vote a bien été enregistré.");
    }

    setBusy(false);
  }

  async function saveEvent() {
    setBusy(true);
    setMessage("");

    const { error } = await supabase.rpc("admin_set_event", {
      p_scheduled_at: eventDate
        ? new Date(eventDate).toISOString()
        : null,
      p_ceremony_open: eventOpen
    });

    setMessage(
      error
        ? error.message
        : "Paramètres de cérémonie enregistrés."
    );

    setBusy(false);
  }

  async function uploadPhoto(file: File) {
    if (!user) return;

    if (file.size > 3 * 1024 * 1024) {
      setMessage("Photo trop lourde (3 Mo maximum).");
      return;
    }

    setBusy(true);
    setMessage("");

    const ext = (file.name.split(".").pop() || "jpg")
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "");

    const path = `${user.id}/avatar-${Date.now()}.${ext}`;

    const up = await supabase.storage
      .from("avatars")
      .upload(path, file, {
        upsert: true,
        contentType: file.type
      });

    if (up.error) {
      setMessage(up.error.message);
      setBusy(false);
      return;
    }

    const { data } = supabase.storage.from("avatars").getPublicUrl(path);

    const { error } = await supabase.rpc("set_my_photo", {
      p_url: data.publicUrl
    });

    setMessage(error ? error.message : "Photo enregistrée.");

    if (!error) await loadData(user);

    setBusy(false);
  }

  async function loadRanking() {
    if (!adminCategory) return;

    setBusy(true);

    const { data, error } = await supabase.rpc("admin_ranking", {
      p_category_id: Number(adminCategory)
    });

    if (error) {
      setMessage(error.message);
      setBusy(false);
      return;
    }

    setRanking(
      (data || []).map((r: any) => ({
        nominee_id: r.nominee_id,
        nominee2_id: r.nominee2_id ?? null,
        total: Number(r.total),
        percentage: Number(r.percentage),
        rank: r.rank,
        is_tied: r.is_tied
      }))
    );

    setTiebreak([]);
    setBusy(false);
  }

  const topTied = ranking.filter((r) => r.is_tied && r.rank <= 3);

  function memberName(id: string | null) {
    if (!id) return "Membre";
    return members.find((m) => m.id === id)?.display_name || "Membre";
  }

  async function publishPodium() {
    if (!adminCategory) return;

    setBusy(true);

    const { error } = await supabase.rpc("admin_publish_podium", {
      p_category_id: Number(adminCategory),
      p_tiebreak_order: tiebreak
    });

    setMessage(
      error
        ? error.message.includes("EGALITE")
          ? "Égalité détectée : choisis l'ordre des ex æquo ci-dessous."
          : error.message
        : "Podium calculé et révélé à tous les participants."
    );

    if (!error && user) await loadData(user);

    setBusy(false);
  }

  async function approveMember(memberId: string, approved: boolean) {
    setBusy(true);

    const { error } = await supabase.rpc("admin_set_approval", {
      p_user_id: memberId,
      p_approved: approved
    });

    setMessage(error ? error.message : "Statut du membre mis à jour.");

    if (!error && user) await loadData(user);

    setBusy(false);
  }

  async function signOut() {
    await supabase.auth.signOut();
    setMessage("Déconnexion effectuée.");
  }

  if (!user) {
    return (
      <main className="shell auth-shell">
        <div className="brand-mark">S<span>★</span></div>
        <p className="eyebrow">LA CÉRÉMONIE OFFICIELLE</p>
        <h1>SHOWTIME <em>AWARDS</em></h1>
        <p className="subhead">Les membres, les moments, les distinctions.</p>

        <section className="panel auth-panel">
          <div className="tabs">
            <button
              className={mode === "signup" ? "active" : ""}
              onClick={() => setMode("signup")}
            >
              Inscription
            </button>
            <button
              className={mode === "login" ? "active" : ""}
              onClick={() => setMode("login")}
            >
              Connexion
            </button>
          </div>

          {mode === "signup" && (
            <>
              <label>Nom à afficher</label>
              <input
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Ton nom"
              />

              <label>Pseudonyme</label>
              <input
                value={pseudonym}
                onChange={(e) => setPseudonym(e.target.value)}
                placeholder="Ton pseudo"
              />
            </>
          )}

          <label>Adresse e-mail</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="nom@exemple.com"
          />

          <label>Mot de passe</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Au moins 8 caractères"
          />

          <button
            className="gold-button wide"
            disabled={
              busy ||
              !email ||
              !password ||
              (mode === "signup" &&
                (!displayName.trim() || !pseudonym.trim()))
            }
            onClick={authenticate}
          >
            {busy
              ? "Patiente..."
              : mode === "signup"
                ? "Envoyer mon inscription"
                : "Se connecter"}
          </button>

          <p className="notice">
            Toute inscription doit être approuvée par l'administrateur avant
            de pouvoir accéder au site.
          </p>

          {message && <p className="message">{message}</p>}
        </section>

        <footer>©️ SHOWTIME AWARDS</footer>
      </main>
    );
  }

  return (
    <main className="shell">
      <header className="topbar">
        <div>
          <div className="mini-brand">S<span>★</span></div>
          <strong>SHOWTIME <em>AWARDS</em></strong>
        </div>
        <button className="quiet-button" onClick={signOut}>
          Déconnexion
        </button>
      </header>

      <section className="welcome">
        <p className="eyebrow">BIENVENUE</p>
        <h1>{profile?.display_name || user.email}</h1>
        <p className="subhead">@{profile?.pseudonym || "membre"}</p>

        <div className="photo-box">
          {profile?.photo_url ? (
            <img className="face-small" src={profile.photo_url} alt="" />
          ) : (
            <div className="face-small face-empty">+</div>
          )}

          <label className="photo-label">
            {profile?.photo_url
              ? "Changer ma photo"
              : "Ajouter ma photo de profil"}
            <input
              type="file"
              accept="image/*"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) {
                  setPhotoFile(f);
                  uploadPhoto(f);
                }
              }}
            />
          </label>
        </div>

        {!profile?.approved && (
          <div className="pending">
            Ton inscription est en attente de validation. Tu pourras accéder
            au contenu après approbation.
          </div>
        )}
      </section>

      <nav className="main-tabs">
        <button
          className={tab === "categories" ? "active" : ""}
          onClick={() => setTab("categories")}
        >
          Catégories
        </button>

        <button
          className={tab === "ceremony" ? "active" : ""}
          onClick={() => setTab("ceremony")}
        >
          Cérémonie
        </button>

        {isAdmin && (
          <button
            className={tab === "admin" ? "active" : ""}
            onClick={() => setTab("admin")}
          >
            Administration
          </button>
        )}
      </nav>

      {tab === "categories" && (
        <section className="content">
          <div className="section-heading">
            <p className="eyebrow">LES DISTINCTIONS</p>
            <h2>Les catégories</h2>
            <p>
              Chaque membre approuvé peut être choisi dans toutes les
              catégories.
            </p>
          </div>

          {!profile?.approved && (
            <p className="pending">
              Tu dois attendre l'approbation de ton inscription pour voter.
            </p>
          )}

          {Object.entries(grouped).map(([group, items]) => (
            <div className="group" key={group}>
              <h3>{group}</h3>

              <div className="category-grid">
                {items.map((cat) => {
                  const duo = isDuo(cat);
                  const alreadyVoted = myVotes.includes(cat.id);
                  const candidates = members.filter(
                    (m) => m.approved && m.id !== user.id
                  );

                  return (
                    <article className="category-card" key={cat.id}>
                      <span className="number">
                        {String(cat.position).padStart(2, "0")}
                      </span>

                      <h4>{cat.name}</h4>

                      {!profile?.approved ? (
                        <p className="notice">En attente d'approbation</p>
                      ) : alreadyVoted ? (
                        <p className="notice">Vote déjà enregistré ✓</p>
                      ) : !eventOpen ? (
                        <p className="notice">Votes actuellement fermés</p>
                      ) : (
                        <div className="vote-area">
                          {duo ? (
                            <>
                              <label>Premier membre</label>
                              <select
                                value={duoSelections[cat.id]?.[0] || ""}
                                onChange={(e) =>
                                  setDuoSelections((old) => ({
                                    ...old,
                                    [cat.id]: [
                                      e.target.value,
                                      old[cat.id]?.[1] || ""
                                    ]
                                  }))
                                }
                              >
                                <option value="">Choisir un membre</option>
                                {candidates.map((m) => (
                                  <option key={m.id} value={m.id}>
                                    {m.display_name} (@{m.pseudonym})
                                  </option>
                                ))}
                              </select>

                              <label>Deuxième membre</label>
                              <select
                                value={duoSelections[cat.id]?.[1] || ""}
                                onChange={(e) =>
                                  setDuoSelections((old) => ({
                                    ...old,
                                    [cat.id]: [
                                      old[cat.id]?.[0] || "",
                                      e.target.value
                                    ]
                                  }))
                                }
                              >
                                <option value="">Choisir un membre</option>
                                {candidates
                                  .filter(
                                    (m) =>
                                      m.id !== duoSelections[cat.id]?.[0]
                                  )
                                  .map((m) => (
                                    <option key={m.id} value={m.id}>
                                      {m.display_name} (@{m.pseudonym})
                                    </option>
                                  ))}
                              </select>
                            </>
                          ) : (
                            <>
                              <label>Choisir un candidat</label>
                              <select
                                value={selections[cat.id] || ""}
                                onChange={(e) =>
                                  setSelections((old) => ({
                                    ...old,
                                    [cat.id]: e.target.value
                                  }))
                                }
                              >
                                <option value="">Sélectionner un membre</option>
                                {candidates.map((m) => (
                                  <option key={m.id} value={m.id}>
                                    {m.display_name} (@{m.pseudonym})
                                  </option>
                                ))}
                              </select>
                            </>
                          )}

                          <button
                            className="gold-button"
                            disabled={busy}
                            onClick={() => castVote(cat)}
                          >
                            Valider mon vote
                          </button>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            </div>
          ))}

          {!categories.length && (
            <p className="notice">
              Les catégories ne sont pas encore chargées.
            </p>
          )}
        </section>
      )}

      {tab === "ceremony" && (
        <section className="content">
          <div className="section-heading">
            <p className="eyebrow">LE GRAND SOIR</p>
            <h2>Les révélations</h2>
            <p>
              Le podium de chaque catégorie apparaît ici lorsque
              l'administrateur lance la révélation.
            </p>
          </div>

          {podiumByCat.length ? (
            <div className="podium-list">
              {podiumByCat.map(([catId, rows]) => {
                const step = shown[catId] ?? 0;
                const first = rows.find((r) => r.rank === 1);
                const others = rows.filter((r) => r.rank > 1);

                return (
                  <article className="podium-card" key={catId}>
                    <p className="eyebrow">
                      {rows[0].categories?.name || "Distinction"}
                    </p>

                    {step === 0 && (
                      <div className="reveal-start">
                        <div className="trophy">🏆</div>
                        <button
                          className="gold-button"
                          onClick={() => {
                            setShown((x) => ({ ...x, [catId]: 1 }));
                            setTimeout(
                              () =>
                                setShown((x) => ({ ...x, [catId]: 2 })),
                              3200
                            );
                          }}
                        >
                          Révéler le gagnant
                        </button>
                      </div>
                    )}

                    {step >= 1 && first && (
                      <div className="winner-spot">
                        <div className="duo-winner">
                          <div className="winner-person">
                            <div
                              className={
                                "face-wrap " +
                                (step === 1 ? "face-anim" : "")
                              }
                            >
                              {first.profiles?.photo_url ? (
                                <img
                                  className="face"
                                  src={first.profiles.photo_url}
                                  alt={first.profiles.display_name}
                                />
                              ) : (
                                <div className="face face-empty">
                                  {(first.profiles?.display_name || "?").slice(
                                    0,
                                    1
                                  )}
                                </div>
                              )}
                              <span className="crown">👑</span>
                            </div>
                            <h3 className="winner-name">
                              {first.profiles?.display_name}
                            </h3>
                            <p className="winner-pseudo">
                              @{first.profiles?.pseudonym}
                            </p>
                          </div>

                          {first.nominee2_id && (
                            <>
                              <div className="duo-plus">+</div>
                              <div className="winner-person">
                                <div
                                  className={
                                    "face-wrap " +
                                    (step === 1 ? "face-anim" : "")
                                  }
                                >
                                  {first.profiles2?.photo_url ? (
                                    <img
                                      className="face"
                                      src={first.profiles2.photo_url}
                                      alt={first.profiles2.display_name}
                                    />
                                  ) : (
                                    <div className="face face-empty">
                                      {(
                                        first.profiles2?.display_name || "?"
                                      ).slice(0, 1)}
                                    </div>
                                  )}
                                  <span className="crown">👑</span>
                                </div>
                                <h3 className="winner-name">
                                  {first.profiles2?.display_name}
                                </h3>
                                <p className="winner-pseudo">
                                  @{first.profiles2?.pseudonym}
                                </p>
                              </div>
                            </>
                          )}
                        </div>

                        <div className="pct-big">
                          {Number(first.percentage).toFixed(1)}%
                        </div>
                        <p className="muted">
                          {first.votes_count} vote(s)
                        </p>
                      </div>
                    )}

                    {step >= 2 && (
                      <div className="runner-ups">
                        {others.map((r) => (
                          <div className="runner" key={r.id}>
                            <span className="rank-badge">{r.rank}</span>

                            {r.profiles?.photo_url ? (
                              <img
                                className="face-small"
                                src={r.profiles.photo_url}
                                alt=""
                              />
                            ) : (
                              <div className="face-small face-empty">
                                {(r.profiles?.display_name || "?").slice(0, 1)}
                              </div>
                            )}

                            <strong>{r.profiles?.display_name}</strong>

                            {r.nominee2_id && (
                              <>
                                <span> + </span>
                                <strong>
                                  {r.profiles2?.display_name || "Membre"}
                                </strong>
                              </>
                            )}

                            <span className="pct-small">
                              {Number(r.percentage).toFixed(1)}%
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="empty-state">
              <div className="trophy">🏆</div>
              <h3>Le suspense continue…</h3>
              <p>Aucun podium n'a encore été révélé.</p>
            </div>
          )}
        </section>
      )}

      {tab === "admin" && isAdmin && (
        <section className="content">
          <div className="section-heading">
            <p className="eyebrow">ESPACE PRIVÉ</p>
            <h2>Administration</h2>
            <p>
              Valide les inscriptions et contrôle chaque révélation.
            </p>
          </div>

          <div className="admin-grid">
            <article className="panel">
              <h3>Inscriptions en attente</h3>

              {members.filter((m) => !m.approved).length === 0 && (
                <p className="muted">
                  Aucune demande en attente visible.
                </p>
              )}

              {members
                .filter((m) => !m.approved)
                .map((m) => (
                  <div className="member-row" key={m.id}>
                    <span>
                      {m.display_name} <small>@{m.pseudonym}</small>
                    </span>

                    <button onClick={() => approveMember(m.id, true)}>
                      Approuver
                    </button>

                    <button
                      className="reject"
                      onClick={() => approveMember(m.id, false)}
                    >
                      Refuser
                    </button>
                  </div>
                ))}
            </article>

            <article className="panel">
              <h3>Horaire et contrôle</h3>

              <label>Date et heure prévues</label>
              <input
                type="datetime-local"
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
              />

              <label className="checkline">
                <input
                  type="checkbox"
                  checked={eventOpen}
                  onChange={(e) => setEventOpen(e.target.checked)}
                />
                Cérémonie ouverte
              </label>

              <button
                className="gold-button"
                onClick={saveEvent}
                disabled={busy}
              >
                Enregistrer
              </button>

              <p className="notice">
                L'heure programmée ne déclenche pas automatiquement les
                révélations. Tu gardes le contrôle manuel.
              </p>
            </article>

            <article className="panel">
              <h3>Podium automatique</h3>

              <p className="notice">
                Le site compte les votes et calcule les pourcentages.
              </p>

              <label>Catégorie</label>

              <select
                value={adminCategory}
                onChange={(e) => {
                  setAdminCategory(
                    e.target.value ? Number(e.target.value) : ""
                  );
                  setRanking([]);
                  setTiebreak([]);
                }}
              >
                <option value="">Sélectionner</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>

              <button
                className="outline-button"
                onClick={loadRanking}
                disabled={!adminCategory || busy}
              >
                Voir le classement
              </button>

              {ranking.map((r, index) => (
                <div
                  className="count-row"
                  key={`${r.nominee_id}-${r.nominee2_id || "solo"}-${index}`}
                >
                  <span>
                    {r.rank}. {memberName(r.nominee_id)}
                    {r.nominee2_id && ` + ${memberName(r.nominee2_id)}`}
                    {r.is_tied ? " (égalité)" : ""}
                  </span>

                  <b>
                    {r.percentage.toFixed(1)}% · {r.total} vote(s)
                  </b>
                </div>
              ))}

              {topTied.length > 0 && (
                <div className="tie-box">
                  <p className="notice">
                    Égalité dans le top 3. Choisis l'ordre des ex æquo :
                  </p>

                  {topTied.map((r) => {
                    const idx = tiebreak.indexOf(r.nominee_id);

                    return (
                      <button
                        key={`${r.nominee_id}-${r.nominee2_id || ""}`}
                        className={
                          "tie-btn " + (idx >= 0 ? "picked" : "")
                        }
                        onClick={() =>
                          setTiebreak((t) =>
                            t.includes(r.nominee_id)
                              ? t.filter((x) => x !== r.nominee_id)
                              : [...t, r.nominee_id]
                          )
                        }
                      >
                        {idx >= 0 ? `${idx + 1}. ` : ""}
                        {memberName(r.nominee_id)}
                        {r.nominee2_id &&
                          ` + ${memberName(r.nominee2_id)}`}
                      </button>
                    );
                  })}
                </div>
              )}

              <button
                className="gold-button"
                disabled={
                  busy ||
                  !adminCategory ||
                  (topTied.length > 0 &&
                    tiebreak.length < topTied.length)
                }
                onClick={publishPodium}
              >
                Lancer la révélation du podium
              </button>
            </article>
          </div>

          <p className="notice">
            Pour des raisons de sécurité, le compte administrateur doit être
            activé dans Supabase avec son identifiant utilisateur. Le mot de
            passe ne doit jamais être placé dans le code du site.
          </p>
        </section>
      )}

      {message && <p className="toast">{message}</p>}

      <footer>
        ©️ SHOWTIME AWARDS · Excellence • Respect • Célébration
      </footer>
    </main>
  );
}
