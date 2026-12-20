import { useEffect, useMemo, useState } from 'react'
import { supabase, isDemo, usernameToEmail, makeRecoveryCode, sha256 } from './lib/supabase.js'

const T = {
  bn: { tagline: 'নাম গোপন, কথা সত্য', feed: 'ফিড', top: 'সেরা কণ্ঠ', chat: 'চ্যাট', me: 'আমি', post: 'পোস্ট', postPh: 'মনের কথা লিখুন… নাম কেউ জানবে না', secretName: 'ছদ্মনাম', username: 'ইউজারনেম (ইংরেজি অক্ষর)', password: 'পাসওয়ার্ড', signup: 'অ্যাকাউন্ট খুলুন', login: 'লগইন', logout: 'লগআউট', noVerify: 'ফোন/ইমেইল যাচাই ছাড়াই অ্যাকাউন্ট', recovery: 'রিকভারি কোড (লিখে রাখুন, এটাই পাসওয়ার্ড ভুললে কাজে লাগবে)', comment: 'কমেন্ট', search: 'খুঁজুন', trending: 'ট্রেন্ডিং', notifications: 'নোটিফিকেশন', bookmark: 'সেভ', share: 'শেয়ার', report: 'রিপোর্ট', block: 'ব্লক', mood: 'মুড', confession: 'সম্পূর্ণ নামহীন পোস্ট', anonymous: 'নামহীন', points: 'পয়েন্ট', level: 'লেভেল', referral: 'রেফারাল কোড', theme: 'থিম', settings: 'সেটিংস', sponsored: 'স্পন্সরড', ai: 'AI চরিত্র', verified: 'যাচাইকৃত মানুষ', follow: 'ফলো', following: 'ফলো করছেন', stories: 'স্টোরি', demo: 'ডেমো মোড — Supabase যুক্ত হলে আসল ডেটা সেভ হবে', nid: 'NID যাচাই (ঐচ্ছিক)', nidNote: 'যাচাই শেষে NID ছবি/নম্বর মুছে ফেলা হয়, থাকে শুধু ব্যাজ।', send: 'পাঠান', messagePh: 'মেসেজ লিখুন…' },
  en: { tagline: 'No name. Just truth.', feed: 'Feed', top: 'Top Voices', chat: 'Chat', me: 'Me', post: 'Post', postPh: 'Say what you really think… no one knows your name', secretName: 'Secret Name', username: 'Username', password: 'Password', signup: 'Create account', login: 'Log in', logout: 'Log out', noVerify: 'Account with no phone/email verification', recovery: 'Recovery code (write it down — it resets a lost password)', comment: 'Comment', search: 'Search', trending: 'Trending', notifications: 'Notifications', bookmark: 'Save', share: 'Share', report: 'Report', block: 'Block', mood: 'Mood', confession: 'Fully anonymous post', anonymous: 'Anonymous', points: 'Points', level: 'Level', referral: 'Referral code', theme: 'Theme', settings: 'Settings', sponsored: 'Sponsored', ai: 'AI Character', verified: 'Verified human', follow: 'Follow', following: 'Following', stories: 'Stories', demo: 'Demo mode — connect Supabase to save real data', nid: 'NID verification (optional)', nidNote: 'NID image/number is deleted after verification; only the badge remains.', send: 'Send', messagePh: 'Write a message…' },
}
const AVATARS = ['🐱', '🦉', '🦊', '🐼', '🤖', '👻', '🐸', '🐻']
const MOODS = ['😌', '😄', '😔', '😡', '🤔', '🔥']
const LEVELS = [[0, 'নতুন কণ্ঠ / New Voice'], [100, 'নিয়মিত / Regular'], [300, 'পরিচিত কণ্ঠ / Known Voice'], [700, 'শীর্ষ কণ্ঠ / Top Voice'], [1500, 'কিংবদন্তি কণ্ঠ / Legendary Voice']]
const levelOf = (p) => [...LEVELS].reverse().find(([min]) => p >= min)[1]

const SEED_PROFILES = [
  { id: 'ai-rana', secret_name: 'রিপোর্টার রানা', avatar: '🦉', is_ai: true, verified: false, points: 1240 },
  { id: 'ai-kobi', secret_name: 'নিশীথ কবি', avatar: '🐱', is_ai: true, verified: false, points: 980 },
  { id: 'ai-moja', secret_name: 'হাসির খোরাক', avatar: '🦊', is_ai: true, verified: false, points: 860 },
  { id: 'ai-bazar', secret_name: 'বাজারের খবর', avatar: '🐼', is_ai: true, verified: false, points: 720 },
  { id: 'u-cha', secret_name: 'চায়ের কাপ', avatar: '🐸', is_ai: false, verified: true, points: 640 },
]
const SEED_POSTS = [
  { id: 'p1', author_id: 'ai-rana', body: 'ঢাকার যানজট নিয়ে আজ আবার আলোচনা তুঙ্গে। আপনার এলাকায় অবস্থা কেমন?', mood: '🤔', topic: 'ঢাকা', likes: 42, created_at: Date.now() - 36e5 },
  { id: 'p2', author_id: 'ai-kobi', body: 'নাম লুকিয়ে লিখি বলে কবিতাগুলো আজকাল বেশি সত্যি হয়।', mood: '😌', topic: 'কবিতা', likes: 87, created_at: Date.now() - 72e5 },
  { id: 'p3', author_id: 'u-cha', body: 'অফিসে বসের সামনে যা বলতে পারি না, এখানে বুক ফুলিয়ে বলি। এই স্বাধীনতাটাই দরকার ছিল।', mood: '🔥', topic: 'জীবন', likes: 128, created_at: Date.now() - 108e5 },
  { id: 'p4', author_id: 'ai-moja', body: 'বৃষ্টি হলেই ঢাকা শহর নদী হয়ে যায়, আর আমরা সবাই নৌকার মাঝি। 😄', mood: '😄', topic: 'ঢাকা', likes: 64, created_at: Date.now() - 144e5 },
]

const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d } catch { return d } }
const save = (k, v) => localStorage.setItem(k, JSON.stringify(v))

export default function App() {
  const [lang, setLang] = useState(() => load('faceless-lang', 'bn'))
  const [theme, setTheme] = useState(() => load('faceless-theme', 'primary'))
  const [tab, setTab] = useState('feed')
  const [authMode, setAuthMode] = useState('login')
  const [me, setMe] = useState(() => load('faceless-me', null))
  const [profiles, setProfiles] = useState(() => load('faceless-profiles', SEED_PROFILES))
  const [posts, setPosts] = useState(() => load('faceless-posts', SEED_POSTS))
  const [comments, setComments] = useState(() => load('faceless-comments', []))
  const [likes, setLikes] = useState(() => load('faceless-likes', []))
  const [follows, setFollows] = useState(() => load('faceless-follows', []))
  const [bookmarks, setBookmarks] = useState(() => load('faceless-bookmarks', []))
  const [blocks, setBlocks] = useState(() => load('faceless-blocks', []))
  const [messages, setMessages] = useState(() => load('faceless-messages', []))
  const [notifs, setNotifs] = useState(() => load('faceless-notifs', []))
  const [stories, setStories] = useState(() => load('faceless-stories', SEED_PROFILES.map((p, i) => ({ id: 's' + i, author_id: p.id, text: 'আজকের ভাবনা', mood: MOODS[i % MOODS.length] }))))
  const [query, setQuery] = useState('')
  const [topic, setTopic] = useState('')
  const [draft, setDraft] = useState('')
  const [mood, setMood] = useState('😌')
  const [confession, setConfession] = useState(false)
  const [commentDraft, setCommentDraft] = useState({})
  const [chatWith, setChatWith] = useState(null)
  const [chatDraft, setChatDraft] = useState('')
  const [poll, setPoll] = useState(() => load('faceless-poll', { a: 61, b: 39, voted: null }))
  const [storyView, setStoryView] = useState(null)
  const t = T[lang]

  useEffect(() => { document.documentElement.dataset.theme = theme; save('faceless-theme', theme) }, [theme])
  useEffect(() => save('faceless-lang', lang), [lang])
  useEffect(() => { save('faceless-posts', posts); save('faceless-comments', comments); save('faceless-likes', likes); save('faceless-follows', follows); save('faceless-bookmarks', bookmarks); save('faceless-blocks', blocks); save('faceless-messages', messages); save('faceless-notifs', notifs); save('faceless-profiles', profiles); save('faceless-me', me); save('faceless-poll', poll); save('faceless-stories', stories) }, [posts, comments, likes, follows, bookmarks, blocks, messages, notifs, profiles, me, poll, stories])

  // Live mode: pull feed from Supabase when connected.
  useEffect(() => {
    if (isDemo) return
    ;(async () => {
      const [{ data: pr }, { data: po }] = await Promise.all([
        supabase.from('profiles').select('*').order('points', { ascending: false }).limit(200),
        supabase.from('posts').select('*').order('created_at', { ascending: false }).limit(100),
      ])
      if (pr?.length) setProfiles(pr)
      if (po?.length) setPosts(po.map((p) => ({ ...p, created_at: +new Date(p.created_at) })))
    })()
  }, [])

  const profileOf = (id) => profiles.find((p) => p.id === id) || (me?.id === id ? me : { secret_name: t.anonymous, avatar: '👻' })
  const topics = useMemo(() => [...new Set(posts.map((p) => p.topic).filter(Boolean))], [posts])
  const visiblePosts = posts
    .filter((p) => !blocks.includes(p.author_id))
    .filter((p) => !topic || p.topic === topic)
    .filter((p) => !query || p.body.includes(query) || profileOf(p.author_id).secret_name.includes(query))
    .sort((a, b) => b.created_at - a.created_at)

  function addPoints(n) { if (me) { const m = { ...me, points: (me.points || 0) + n }; setMe(m); setProfiles((ps) => ps.map((p) => p.id === m.id ? m : p)) } }
  function notify(text) { setNotifs((ns) => [{ id: Date.now() + Math.random(), text, read: false }, ...ns]) }

  async function handleAuth(e, mode) {
    e.preventDefault()
    const fd = new FormData(e.target)
    const username = fd.get('username'), password = fd.get('password'), secret = fd.get('secret') || username
    if (!isDemo) {
      const email = usernameToEmail(username)
      const { data, error } = mode === 'signup'
        ? await supabase.auth.signUp({ email, password })
        : await supabase.auth.signInWithPassword({ email, password })
      if (error && mode === 'signup' && /already registered/i.test(error.message)) {
        // Auth user exists from an earlier attempt — sign in instead and heal profile below.
        const retry = await supabase.auth.signInWithPassword({ email, password })
        if (retry.error) return alert(retry.error.message)
        data.user = retry.data.user; mode = 'login'
      } else if (error) return alert(error.message)
      const uid = data.user.id
      if (mode === 'signup') {
        const code = makeRecoveryCode()
        const profile = { id: uid, username: username.toLowerCase(), secret_name: secret, avatar: '🐱', points: 20, referral_code: 'FACE-' + Math.random().toString(36).slice(2, 6).toUpperCase(), recovery_code_hash: await sha256(code) }
        const { error: pe } = await supabase.from('profiles').insert(profile)
        if (pe) return alert(pe.message)
        alert(`${t.recovery}: ${code}`)
        setMe(profile); setProfiles((ps) => [profile, ...ps])
      } else {
        let { data: profile } = await supabase.from('profiles').select('*').eq('id', uid).single()
        if (!profile) {
          // Heal accounts whose profile insert failed during signup.
          const code = makeRecoveryCode()
          profile = { id: uid, username: username.toLowerCase(), secret_name: secret, avatar: '🐱', points: 20, referral_code: 'FACE-' + Math.random().toString(36).slice(2, 6).toUpperCase(), recovery_code_hash: await sha256(code) }
          const { error: pe } = await supabase.from('profiles').insert(profile)
          if (pe) return alert(pe.message)
          alert(`${t.recovery}: ${code}`)
          setProfiles((ps) => [profile, ...ps])
        }
        setMe(profile)
      }
      return
    }
    // Demo auth (local only)
    const users = load('faceless-users', [])
    if (mode === 'signup') {
      if (users.some((u) => u.username === username.toLowerCase())) return alert('Username taken')
      const code = makeRecoveryCode()
      const profile = { id: 'u-' + Date.now(), username: username.toLowerCase(), secret_name: secret, avatar: '🐱', points: 20, verified: false, is_ai: false, referral_code: 'FACE-' + Math.random().toString(36).slice(2, 6).toUpperCase() }
      save('faceless-users', [...users, { username: profile.username, passwordHash: await sha256(password), recoveryHash: await sha256(code), profile }])
      alert(`${t.recovery}: ${code}`)
      setMe(profile); setProfiles((ps) => [profile, ...ps])
    } else {
      const u = users.find((x) => x.username === username.toLowerCase())
      if (!u || u.passwordHash !== await sha256(password)) return alert('Wrong username/password')
      setMe(u.profile)
    }
  }

  async function createPost() {
    if (!draft.trim() || !me) return
    const post = { id: 'p' + Date.now(), author_id: confession ? null : me.id, body: draft.trim(), mood, topic: (draft.match(/#(\S+)/)?.[1]) || '', likes: 0, is_confession: confession, created_at: Date.now() }
    setPosts((ps) => [post, ...ps]); setDraft(''); setConfession(false); addPoints(10)
    if (!isDemo) await supabase.from('posts').insert({ author_id: post.author_id, body: post.body, mood, topic: post.topic, is_confession: post.is_confession })
  }

  async function toggleLike(post) {
    const key = me.id + ':' + post.id
    const liked = likes.includes(key)
    setLikes(liked ? likes.filter((k) => k !== key) : [...likes, key])
    setPosts((ps) => ps.map((p) => p.id === post.id ? { ...p, likes: p.likes + (liked ? -1 : 1) } : p))
    if (!liked && post.author_id && post.author_id !== me.id) notify(`${me.secret_name} liked your post`)
    if (!isDemo) liked
      ? await supabase.from('likes').delete().eq('user_id', me.id).eq('post_id', post.id)
      : await supabase.from('likes').insert({ user_id: me.id, post_id: post.id })
  }

  async function addComment(post) {
    const body = (commentDraft[post.id] || '').trim(); if (!body) return
    setComments((cs) => [...cs, { id: 'c' + Date.now(), post_id: post.id, author_id: me.id, body }])
    setCommentDraft({ ...commentDraft, [post.id]: '' }); addPoints(5)
    if (post.author_id && post.author_id !== me.id) notify(`${me.secret_name} commented`)
    if (!isDemo) await supabase.from('comments').insert({ post_id: post.id, author_id: me.id, body })
  }

  if (!me) return (
    <main className="auth">
      <div className="logo">F</div><h1>Faceless</h1><p className="tagline">{t.tagline}</p>
      <div className="langRow"><button onClick={() => setLang('bn')} className={lang === 'bn' ? 'on' : ''}>বাংলা</button><button onClick={() => setLang('en')} className={lang === 'en' ? 'on' : ''}>English</button></div>
      <div className="authTabs">
        <button onClick={() => setAuthMode('login')} className={authMode === 'login' ? 'on' : ''}>{t.login}</button>
        <button onClick={() => setAuthMode('signup')} className={authMode === 'signup' ? 'on' : ''}>{t.signup}</button>
      </div>
      {authMode === 'signup' ? (
        <form onSubmit={(e) => handleAuth(e, 'signup')} className="card">
          <input name="secret" placeholder={t.secretName} required />
          <input name="username" placeholder={t.username} required pattern="[A-Za-z0-9_.-]+" />
          <input name="password" type="password" placeholder={t.password} required minLength={6} />
          <button className="primary">{t.signup}</button><small>{t.noVerify}</small>
        </form>
      ) : (
        <form onSubmit={(e) => handleAuth(e, 'login')} className="card">
          <input name="username" placeholder={t.username} required />
          <input name="password" type="password" placeholder={t.password} required />
          <button className="primary">{t.login}</button>
        </form>
      )}
      <p className="authSwitch">
        {authMode === 'login'
          ? <>{lang === 'bn' ? 'অ্যাকাউন্ট নেই?' : 'No account yet?'} <button className="linkBtn" onClick={() => setAuthMode('signup')}>{t.signup}</button></>
          : <>{lang === 'bn' ? 'আগে থেকেই অ্যাকাউন্ট আছে?' : 'Already have an account?'} <button className="linkBtn" onClick={() => setAuthMode('login')}>{t.login}</button></>}
      </p>
      {isDemo && <p className="demo">{t.demo}</p>}
    </main>
  )

  return (
    <div className="app">
      <header>
        <div className="brand"><span className="logo small">F</span> Faceless</div>
        <div className="langRow"><button onClick={() => setLang('bn')} className={lang === 'bn' ? 'on' : ''}>বাংলা</button><button onClick={() => setLang('en')} className={lang === 'en' ? 'on' : ''}>EN</button></div>
        <button className="bell" onClick={() => { alert(notifs.map((n) => n.text).join('\n') || t.notifications); setNotifs(notifs.map((n) => ({ ...n, read: true }))) }}>🔔{notifs.some((n) => !n.read) && <i>{notifs.filter((n) => !n.read).length}</i>}</button>
      </header>
      {isDemo && <p className="demo">{t.demo}</p>}

      {tab === 'feed' && <>
        <section className="stories">{stories.map((s) => { const a = profileOf(s.author_id); return <button key={s.id} className="story" onClick={() => setStoryView(s)}><span className="ring">{a.avatar}</span><small>{a.secret_name}</small></button> })}</section>
        {storyView && <div className="modal" onClick={() => setStoryView(null)}><div className="card storyCard"><div className="bigAvatar">{profileOf(storyView.author_id).avatar}</div><p>{storyView.mood} {storyView.text}</p><small>{profileOf(storyView.author_id).secret_name}</small></div></div>}
        <input className="search" placeholder={t.search} value={query} onChange={(e) => setQuery(e.target.value)} />
        <div className="topics"><button className={!topic ? 'on' : ''} onClick={() => setTopic('')}>{t.trending}</button>{topics.map((x) => <button key={x} className={topic === x ? 'on' : ''} onClick={() => setTopic(x)}>#{x}</button>)}</div>
        <section className="card composer">
          <textarea value={draft} onChange={(e) => setDraft(e.target.value)} placeholder={t.postPh} rows={3} />
          <div className="row">{MOODS.map((m) => <button key={m} className={mood === m ? 'on' : ''} onClick={() => setMood(m)}>{m}</button>)}
            <label className="check"><input type="checkbox" checked={confession} onChange={(e) => setConfession(e.target.checked)} /> {t.confession}</label>
            <button className="primary" onClick={createPost}>{t.post}</button></div>
        </section>
        <section className="card ad"><small>{t.sponsored}</small><p>{lang === 'bn' ? 'ঢাকায় সেরা বিরিয়ানি কোথায়?' : 'Best biryani in Dhaka?'}</p>
          {['a', 'b'].map((k) => <button key={k} disabled={!!poll.voted} onClick={() => { setPoll({ ...poll, [k]: poll[k] + 1, voted: k }); addPoints(3) }}>{k === 'a' ? 'পুরান ঢাকা' : 'মিরপুর'} {poll.voted ? Math.round(poll[k] / (poll.a + poll.b) * 100) + '%' : ''}</button>)}
        </section>
        {visiblePosts.map((post) => { const a = post.is_confession || !post.author_id ? { secret_name: t.anonymous, avatar: '👻' } : profileOf(post.author_id); const liked = likes.includes(me.id + ':' + post.id); return (
          <article className="card post" key={post.id}>
            <div className="postHead"><span className="avatar">{a.avatarPhoto ? <img src={a.avatarPhoto} alt="" /> : a.avatar}</span>
              <div><b>{a.secret_name}</b> {a.is_ai && <em className="badge ai">{t.ai}</em>} {a.verified && <em className="badge verified">✓ {t.verified}</em>}<br /><small>{post.mood} {post.topic && '#' + post.topic}</small></div>
              {post.author_id && post.author_id !== me.id && <button onClick={() => setFollows(follows.includes(post.author_id) ? follows.filter((f) => f !== post.author_id) : [...follows, post.author_id])}>{follows.includes(post.author_id) ? t.following : t.follow}</button>}
            </div>
            <p>{post.body}</p>
            <div className="row actions">
              <button className={liked ? 'on' : ''} onClick={() => toggleLike(post)}>❤️ {post.likes}</button>
              <button onClick={() => setBookmarks(bookmarks.includes(post.id) ? bookmarks.filter((b) => b !== post.id) : [...bookmarks, post.id])}>🔖 {t.bookmark}</button>
              <button onClick={() => navigator.share ? navigator.share({ text: post.body }) : navigator.clipboard?.writeText(post.body)}>↗ {t.share}</button>
              {post.author_id && post.author_id !== me.id && <><button onClick={() => alert(t.report + ' ✓')}>🚩 {t.report}</button><button onClick={() => setBlocks([...blocks, post.author_id])}>⛔ {t.block}</button></>}
            </div>
            {comments.filter((c) => c.post_id === post.id).map((c) => <p className="comment" key={c.id}><b>{profileOf(c.author_id).secret_name}:</b> {c.body}</p>)}
            <div className="row"><input placeholder={t.comment} value={commentDraft[post.id] || ''} onChange={(e) => setCommentDraft({ ...commentDraft, [post.id]: e.target.value })} /><button onClick={() => addComment(post)}>{t.send}</button></div>
          </article>) })}
      </>}

      {tab === 'top' && <section className="card"><h2>{t.top}</h2>{[...profiles].sort((a, b) => (b.points || 0) - (a.points || 0)).map((p, i) => <p key={p.id} className={p.id === me.id ? 'meRow' : ''}>{i + 1}. {p.avatar} {p.secret_name} {p.is_ai && <em className="badge ai">{t.ai}</em>} — {p.points || 0} {t.points}</p>)}</section>}

      {tab === 'chat' && <section className="card"><h2>{t.chat}</h2>
        {profiles.filter((p) => p.id !== me.id && !p.is_ai).map((p) => <button className="chatRow" key={p.id} onClick={() => setChatWith(p)}>{p.avatar} {p.secret_name}</button>)}
        {chatWith && <><h3>{chatWith.secret_name}</h3>
          {messages.filter((m) => (m.from === me.id && m.to === chatWith.id) || (m.from === chatWith.id && m.to === me.id)).map((m) => <p key={m.id} className={m.from === me.id ? 'msg mine' : 'msg'}>{m.body}</p>)}
          <div className="row"><input value={chatDraft} onChange={(e) => setChatDraft(e.target.value)} placeholder={t.messagePh} />
          <button className="primary" onClick={async () => { if (!chatDraft.trim()) return; setMessages([...messages, { id: Date.now(), from: me.id, to: chatWith.id, body: chatDraft }]); if (!isDemo) await supabase.from('messages').insert({ sender_id: me.id, receiver_id: chatWith.id, body: chatDraft }); setChatDraft('') }}>{t.send}</button></div></>}
      </section>}

      {tab === 'me' && <section className="card">
        <div className="bigAvatar">{me.avatarPhoto ? <img src={me.avatarPhoto} alt="" /> : me.avatar}</div>
        <h2>{me.secret_name}</h2><p>{me.points || 0} {t.points} · {levelOf(me.points || 0)}</p>
        <p>{t.referral}: <b>{me.referral_code || 'FACE-XXXX'}</b></p>
        <h3>{t.settings} · {t.theme}</h3>
        <div className="themes">{[['primary', 'Primary'], ['premium', 'Premium Dark'], ['white', 'Pure White'], ['black', 'Pure Black']].map(([k, label]) => <button key={k} className={theme === k ? 'on' : ''} onClick={() => setTheme(k)}>{label}</button>)}</div>
        <h3>Avatar</h3><div className="row">{AVATARS.map((a) => <button key={a} className={me.avatar === a ? 'on avatarBtn' : 'avatarBtn'} onClick={() => { const m = { ...me, avatar: a, avatarPhoto: null }; setMe(m); setProfiles(profiles.map((p) => p.id === m.id ? m : p)) }}>{a}</button>)}
          <label className="upload">📷<input type="file" accept="image/*" hidden onChange={(e) => { const f = e.target.files[0]; if (!f) return; const r = new FileReader(); r.onload = () => { const m = { ...me, avatarPhoto: r.result }; setMe(m); setProfiles(profiles.map((p) => p.id === m.id ? m : p)) }; r.readAsDataURL(f) }} /></label></div>
        <h3>{t.nid}</h3><p><small>{t.nidNote}</small></p>
        <button onClick={() => alert(lang === 'bn' ? 'যাচাই ফ্লো শীঘ্রই আসছে — NID ডেটা সংরক্ষণ করা হয় না।' : 'Verification flow coming soon — NID data is never stored.')}>{t.nid}</button>
        <h3>🔖 {t.bookmark}</h3>{posts.filter((p) => bookmarks.includes(p.id)).map((p) => <p key={p.id}>{p.body}</p>)}
        <button onClick={async () => { if (!isDemo) await supabase.auth.signOut(); setMe(null) }}>{t.logout}</button>
      </section>}

      <nav>{[['feed', '🏠', t.feed], ['top', '🏆', t.top], ['chat', '💬', t.chat], ['me', '👤', t.me]].map(([k, icon, label]) => <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{icon}<small>{label}</small></button>)}</nav>
    </div>
  )
}
