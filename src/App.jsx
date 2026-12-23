import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import NewsFeeds, { PostCard } from './NewsFeeds'
import { idOf, arrayOf } from './utils'
const BASE = "https://route-posts.routemisr.com";
async function request(path, token, options = {}) {
  const headers = {
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.body && !(options.body instanceof FormData)
      ? { "Content-Type": "application/json" }
      : {}),
    ...options.headers,
  };
  const response = await fetch(BASE + path, { ...options, headers });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || data.success === false)
    throw new Error(data.message || `Request failed (${response.status})`);
  return data;
}
const tokenOf = (result) => result?.data?.token || result?.token;
const objectOf = (result, key) =>
  result?.data?.[key] || result?.[key] || result?.data || result;
function cleanForm(form) {
  const data = new FormData(form);
  if (!data.get("image")?.size) data.delete("image");
  return data;
}
function Auth({ onAuth }) {
  const [signup, setSignup] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (event) => {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const body = Object.fromEntries(new FormData(event.currentTarget));
      const result = await request(
        signup ? "/users/signup" : "/users/signin",
        "",
        { method: "POST", body: JSON.stringify(body) },
      );
      const token = tokenOf(result);
      if (!token) throw new Error("No token was returned. Please sign in.");
      onAuth(token);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <main className="auth-wrap">
      <div className="brand-block">
        <span className="logo">R</span>
        <h1>Route Social</h1>
        <p>Connect, share and keep up with your community.</p>
      </div>
      <form key={String(signup)} className="card auth" onSubmit={submit}>
        <h2>{signup ? "Create an account" : "Welcome back"}</h2>
        <p className="muted">
          {signup ? "Join the conversation." : "Sign in to see your feed."}
        </p>
        {signup && (
          <>
            <label>
              Name
              <input name="name" required autoComplete="name" />
            </label>
            <label>
              Username
              <input name="username" required autoComplete="username" />
            </label>
          </>
        )}
        <label>
          Email
          <input name="email" type="email" required autoComplete="email" />
        </label>
        {signup && (
          <>
            <label>
              Date of birth
              <input name="dateOfBirth" type="date" required />
            </label>
            <label>
              Gender
              <select name="gender" required defaultValue="">
                <option value="" disabled>
                  Select gender
                </option>
                <option value="male">Male</option>
                <option value="female">Female</option>
              </select>
            </label>
          </>
        )}
        <label>
          Password
          <input
            name="password"
            type="password"
            required
            autoComplete={signup ? "new-password" : "current-password"}
          />
        </label>
        {signup && (
          <label>
            Confirm password
            <input
              name="rePassword"
              type="password"
              required
              autoComplete="new-password"
            />
          </label>
        )}
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <button className="primary" disabled={busy}>
          {busy ? "Please wait…" : signup ? "Sign up" : "Sign in"}
        </button>
        <button
          type="button"
          className="link"
          onClick={() => {
            setError("");
            setSignup(!signup);
          }}
        >
          {signup
            ? "Already have an account? Sign in"
            : "New here? Create an account"}
        </button>
      </form>
    </main>
  );
}
function Composer({ kind, onSubmit }) {
  const [fileName, setFileName] = useState("");
  return (
    <form className="card composer" onSubmit={onSubmit} onReset={() => setFileName("")}>
      <h3>{kind === "post" ? "Share something" : "Add a comment"}</h3>
      <textarea
        name={kind === "post" ? "body" : "content"}
        required
        placeholder={
          kind === "post" ? "What is on your mind?" : "Write a comment…"
        }
      />
      <div className="form-row">
<label className="file-label"><input name="image" type="file" accept="image/*" onChange={(e) => setFileName(e.target.files?.[0]?.name || "")} /><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="3" /><circle cx="8.5" cy="9" r="1.5" /><path d="m4 17 5-5 3 3 3-3 5 5" /></svg><span>{fileName || "Add image"}</span></label>
<button className="primary">          {kind === "post" ? "Post" : "Comment"}
        </button>
      </div>
    </form>
  );
}
function Detail({ id, token, api, viewerId, onEditPost, onDeletePost, run }) {
  const [page, setPage] = useState(1);
  const postQuery = useQuery({
    queryKey: ["post", id, token],
    queryFn: () => api(`/posts/${id}`),
    enabled: !!id,
  });
  const commentsQuery = useQuery({
    queryKey: ["comments", id, page, token],
    queryFn: () => api(`/posts/${id}/comments?page=${page}&limit=10`),
    enabled: !!id,
  });
  const submit = (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const body = cleanForm(form);
    run(async () => {
      await api(`/posts/${id}/comments`, { method: "POST", body });
      form.reset();
      setPage(1);
    });
  };
  const edit = (comment) => {
    const value = window.prompt("Edit comment", comment.content || "");
    if (value === null || !value.trim()) return;
    const body = new FormData();
    body.append("content", value);
    run(() =>
      api(`/posts/${id}/comments/${idOf(comment)}`, { method: "PUT", body }),
    );
  };
  const remove = (comment) => {
    if (window.confirm("Delete this comment?"))
      run(() =>
        api(`/posts/${id}/comments/${idOf(comment)}`, { method: "DELETE" }),
      );
  };
  if (postQuery.isPending) return <p>Loading post…</p>;
  if (postQuery.isError)
    return <p className="error">{postQuery.error.message}</p>;
  const post = objectOf(postQuery.data, "post");
  const comments = arrayOf(commentsQuery.data, "comments");
  return (
    <>
      <button
        className="link back"
        onClick={() => {
          window.location.hash = "feed";
        }}
      >
        ← Back to feed
      </button>
      <PostCard
        post={post}
        api={api}
        viewerId={viewerId}
        onOpen={() => document.getElementById("comments")?.focus()}
        onEdit={onEditPost}
        onDelete={onDeletePost}
      />
      <h2 id="comments" tabIndex={-1}>Comments</h2>
      <Composer kind="comment" onSubmit={submit} />
      {commentsQuery.isPending ? (
        <p>Loading comments…</p>
      ) : commentsQuery.isError ? (
        <p className="error">{commentsQuery.error.message}</p>
      ) : comments.length ? (
        comments.map((comment) => {
          const author =
            comment.user || comment.author || comment.commentCreator || {};
          const mine = viewerId && idOf(author) === viewerId;
          const image =
            typeof comment.image === "string"
              ? comment.image
              : comment.image?.url;
          return (
            <article className="card comment" key={idOf(comment)}>
              <strong>{author.name || author.username || "User"}</strong>
              <p>{comment.content}</p>
              {image && (
                <img
                  className="post-image"
                  src={image}
                  alt="Comment attachment"
                />
              )}
              {mine && (
                <div className="actions">
                  <button className="link" onClick={() => edit(comment)}>
                    Edit
                  </button>
                  <button
                    className="link danger"
                    onClick={() => remove(comment)}
                  >
                    Delete
                  </button>
                </div>
              )}
            </article>
          );
        })
      ) : (
        <p className="muted">No comments yet.</p>
      )}
      <div className="pagination">
        <button onClick={() => setPage(page - 1)} disabled={page === 1}>
          Previous
        </button>
        <span>Page {page}</span>
        <button
          onClick={() => setPage(page + 1)}
          disabled={comments.length < 10}
        >
          Next
        </button>
      </div>
    </>
  );
}
function Profile({ query, api, setToken }) {
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const changePassword = async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    setError("");
    setMessage("");
    try {
      const body = Object.fromEntries(new FormData(form));
      const result = await api("/users/change-password", {
        method: "PATCH",
        body: JSON.stringify(body),
      });
      if (tokenOf(result)) setToken(tokenOf(result));
      form.reset();
      setMessage("Password changed.");
    } catch (err) {
      setError(err.message);
    }
  };
  if (query.isPending) return <p>Loading profile…</p>;
  if (query.isError) return <p className="error">{query.error.message}</p>;
  const user = objectOf(query.data, "user");
  return (
    <>
      <section className="card profile">
        <div className="avatar large">
          {(user.name || user.username || "U")[0].toUpperCase()}
        </div>
        <div>
          <h2>{user.name || user.username || "Profile"}</h2>
          <p className="muted">@{user.username || "user"}</p>
          <p>{user.email}</p>
        </div>
      </section>
      <form className="card settings" onSubmit={changePassword}>
        <h2>Change password</h2>
        <label>
          Current password
          <input
            type="password"
            name="password"
            autoComplete="current-password"
            required
          />
        </label>
        <label>
          New password
          <input
            type="password"
            name="newPassword"
            autoComplete="new-password"
            required
          />
        </label>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        {message && (
          <p className="success" role="status">
            {message}
          </p>
        )}
        <button className="primary">Change password</button>
      </form>
    </>
  );
}
export default function App() {
  const [token, setTokenState] = useState(
    () => sessionStorage.getItem("route-token") || "",
  );
  const [page, setPage] = useState(
    () => window.location.hash.slice(1) || "feed",
  );
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const client = useQueryClient();
  useEffect(() => {
    const update = () => setPage(window.location.hash.slice(1) || "feed");
    window.addEventListener("hashchange", update);
    return () => window.removeEventListener("hashchange", update);
  }, []);
  const setToken = (value) => {
    if (value) sessionStorage.setItem("route-token", value);
    else sessionStorage.removeItem("route-token");
    setTokenState(value);
  };
  const api = (path, options) => request(path, token, options);
  const profile = useQuery({
    queryKey: ["profile", token],
    queryFn: () => api("/users/profile-data"),
    enabled: !!token,
  });
  const user = profile.data ? objectOf(profile.data, "user") : {};
  const viewerId = idOf(user);
  const run = async (action) => {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await action();
      await client.invalidateQueries();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };
  const create = (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const body = cleanForm(form);
    run(async () => {
      await api("/posts", { method: "POST", body });
      form.reset();
    });
  };
  const editPost = (post) => {
    const value = window.prompt("Edit post", post.body || "");
    if (value === null || !value.trim()) return;
    const body = new FormData();
    body.append("body", value);
    run(() => api(`/posts/${idOf(post)}`, { method: "PUT", body }));
  };
  const deletePost = (post) => {
    if (window.confirm("Delete this post?"))
      run(async () => {
        await api(`/posts/${idOf(post)}`, { method: "DELETE" });
        window.location.hash = "feed";
      });
  };
  const logout = () => {
    setToken("");
    client.clear();
    setError("");
    window.location.hash = "feed";
  };
  if (!token) return <Auth onAuth={setToken} />;
  const postId = page.startsWith("post/") ? page.slice(5) : "";
  return (
    <>
      <header className="topbar">
        <a href="#feed" className="brand">
          <span className="logo">R</span> Route Social
        </a>
        <nav aria-label="Main navigation">
          <a href="#feed" className={page === "feed" ? "active" : ""}>
            Feed
          </a>
          <a href="#profile" className={page === "profile" ? "active" : ""}>
            Profile
          </a>
          <button className="link" onClick={logout}>
            Sign out
          </button>
        </nav>
      </header>
      <main className="layout">
        <aside>
          <h3>Community</h3>
          <a href="#feed">News feed</a>
          <a href="#profile">My profile</a>
        </aside>
        <div className="content">
          {error && (
            <p className="error card" role="alert">
              {error}
            </p>
          )}
          {busy && (
            <p className="muted" role="status">
              Saving…
            </p>
          )}
          {page === "profile" ? (
            <Profile query={profile} api={api} setToken={setToken} />
          ) : postId ? (
            <Detail
              key={postId}
              id={postId}
              token={token}
              api={api}
              viewerId={viewerId}
              onEditPost={editPost}
              onDeletePost={deletePost}
              run={run}
            />
          ) : (
            <>
              <div className="page-title">
                <div>
                  <span className="eyebrow">COMMUNITY</span>
                  <h1>News feed</h1>
                  <p className="muted">The latest from your community</p>
                </div>
              </div>
              <Composer kind="post" onSubmit={create} />
              <NewsFeeds
                api={api}
                token={token}
                viewerId={viewerId}
                onOpen={(id) => {
                  window.location.hash = `post/${id}`;
                }}
                onEdit={editPost}
                onDelete={deletePost}
              />
            </>
          )}
        </div>
      </main>
    </>
  );
}
