import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { supabase, isDemo, usernameToEmail, makeRecoveryCode, sha256 } from './lib/supabase.js'

const T = {
  bn: { tagline: 'নাম গোপন, কথা সত্য', positioning: 'আসল পরিচয় না জানিয়ে নিজেকে প্রকাশ করুন, মানুষের সঙ্গে যুক্ত হোন, নিজের community খুঁজে নিন।', feed: 'ফিড', top: 'লিডারবোর্ড', chat: 'চ্যাট', me: 'আমি', post: 'পোস্ট', postPh: 'মনের কথা লিখুন… নাম কেউ জানবে না', secretName: 'ছদ্মনাম', username: 'ইউজারনেম (ইংরেজি অক্ষর, ৩-৩০)', password: 'পাসওয়ার্ড (কমপক্ষে ৬ অক্ষর)', signup: 'অ্যাকাউন্ট খুলুন', login: 'লগইন', logout: 'লগআউট', noVerify: 'ফোন/ইমেইল যাচাই ছাড়াই অ্যাকাউন্ট', recovery: 'রিকভারি কোড', recoveryNote: 'এই কোডটা এখনই লিখে রাখুন বা কপি করুন। পাসওয়ার্ড ভুলে গেলে এটাই অ্যাকাউন্ট ফেরত পাওয়ার প্রমাণ। কোডটা আর দেখানো হবে না।', copy: 'কপি করুন', copied: 'কপি হয়েছে', done: 'বুঝেছি, সেভ করেছি', comment: 'কমেন্ট লিখুন…', search: 'পোস্ট বা ছদ্মনাম খুঁজুন', trending: 'সব পোস্ট', notifications: 'নোটিফিকেশন', bookmark: 'সেভ', share: 'শেয়ার', report: 'রিপোর্ট', block: 'ব্লক', unblock: 'আনব্লক', mood: 'মুড', confession: 'সম্পূর্ণ নামহীন পোস্ট', anonymous: 'নামহীন', points: 'পয়েন্ট', level: 'লেভেল', referral: 'রেফারাল কোড', referralPh: 'রেফারাল কোড (থাকলে, ঐচ্ছিক)', theme: 'থিম', settings: 'সেটিংস', sponsored: 'স্পন্সরড', ai: 'AI চরিত্র', verified: 'যাচাইকৃত মানুষ', follow: 'ফলো', following: 'ফলো করছেন', followers: 'ফলোয়ার', stories: 'স্টোরি', addStory: 'আপনার স্টোরি', storyPh: 'আজকের ভাবনা লিখুন…', demo: 'ডেমো মোড — Supabase যুক্ত হলে আসল ডেটা সেভ হবে', nid: 'NID যাচাই (ঐচ্ছিক)', nidNote: 'যাচাই শেষে NID ছবি/নম্বর মুছে ফেলা হয়, থাকে শুধু ব্যাজ।', send: 'পাঠান', messagePh: 'মেসেজ লিখুন…', loading: 'লোড হচ্ছে…', emptyFeed: 'এখনো কোনো পোস্ট নেই। প্রথম পোস্টটা আপনিই করুন!', emptySearch: 'কিছু পাওয়া যায়নি।', emptyChat: 'এখনো অন্য কোনো ব্যবহারকারী নেই। বন্ধুদের ডাকুন!', emptyNotif: 'কোনো নোটিফিকেশন নেই।', emptyBookmarks: 'সেভ করা পোস্ট নেই।', myPosts: 'আমার পোস্ট', blocked: 'ব্লক করা', save: 'সেভ করুন', bio: 'আপনার সম্পর্কে (ঐচ্ছিক)', delete: 'মুছুন', refresh: 'রিফ্রেশ', likedYour: 'আপনার পোস্টে লাইক দিয়েছেন', commentedYour: 'আপনার পোস্টে কমেন্ট করেছেন', followedYou: 'আপনাকে ফলো করেছেন', reported: 'রিপোর্ট পাঠানো হয়েছে', blockedMsg: 'ব্লক করা হয়েছে', shared: 'লিংক কপি হয়েছে', errGeneric: 'কিছু একটা ভুল হয়েছে, আবার চেষ্টা করুন।', errLogin: 'ইউজারনেম বা পাসওয়ার্ড ভুল।', errUsername: 'ইউজারনেম ৩-৩০ অক্ষর হতে হবে (ইংরেজি অক্ষর, সংখ্যা, _ . -)।', errTaken: 'এই ইউজারনেম আগেই নেওয়া হয়েছে।', errRate: 'অনেকবার চেষ্টা হয়েছে, কিছুক্ষণ পরে আবার চেষ্টা করুন।', forgot: 'পাসওয়ার্ড ভুলে গেছেন?', forgotNote: 'রিকভারি কোড দিয়ে পাসওয়ার্ড রিসেটের ব্যবস্থা শীঘ্রই আসছে। ততদিন কোডটা যত্নে রাখুন।', wait: 'অপেক্ষা করুন…', close: 'বন্ধ করুন', posts: 'পোস্ট', avatarTooBig: 'ছবি ২MB-এর কম হতে হবে।', profileSaved: 'প্রোফাইল সেভ হয়েছে' },
  en: { tagline: 'No name. Just truth.', positioning: 'Express yourself, build connections and find your community — without exposing your real identity.', feed: 'Feed', top: 'Leaderboard', chat: 'Chat', me: 'Me', post: 'Post', postPh: 'Say what you really think… no one knows your name', secretName: 'Secret Name', username: 'Username (3-30 characters)', password: 'Password (at least 6 characters)', signup: 'Create account', login: 'Log in', logout: 'Log out', noVerify: 'Account with no phone/email verification', recovery: 'Recovery code', recoveryNote: 'Write this code down or copy it now. It proves the account is yours if you forget your password. It will not be shown again.', copy: 'Copy', copied: 'Copied', done: 'Saved it', comment: 'Write a comment…', search: 'Search posts or secret names', trending: 'All posts', notifications: 'Notifications', bookmark: 'Save', share: 'Share', report: 'Report', block: 'Block', unblock: 'Unblock', mood: 'Mood', confession: 'Fully anonymous post', anonymous: 'Anonymous', points: 'Points', level: 'Level', referral: 'Referral code', referralPh: 'Referral code (optional)', theme: 'Theme', settings: 'Settings', sponsored: 'Sponsored', ai: 'AI Character', verified: 'Verified human', follow: 'Follow', following: 'Following', followers: 'Followers', stories: 'Stories', addStory: 'Your story', storyPh: 'Share a thought for today…', demo: 'Demo mode — connect Supabase to save real data', nid: 'NID verification (optional)', nidNote: 'NID image/number is deleted after verification; only the badge remains.', send: 'Send', messagePh: 'Write a message…', loading: 'Loading…', emptyFeed: 'No posts yet. Be the first to post!', emptySearch: 'Nothing found.', emptyChat: 'No other users yet. Invite your friends!', emptyNotif: 'No notifications.', emptyBookmarks: 'No saved posts.', myPosts: 'My posts', blocked: 'Blocked', save: 'Save', bio: 'About you (optional)', delete: 'Delete', refresh: 'Refresh', likedYour: 'liked your post', commentedYour: 'commented on your post', followedYou: 'followed you', reported: 'Report sent', blockedMsg: 'Blocked', shared: 'Link copied', errGeneric: 'Something went wrong, please try again.', errLogin: 'Wrong username or password.', errUsername: 'Username must be 3-30 characters (letters, numbers, _ . -).', errTaken: 'That username is already taken.', errRate: 'Too many attempts, please wait and try again.', forgot: 'Forgot password?', forgotNote: 'Password reset with your recovery code is coming soon. Keep the code safe until then.', wait: 'Please wait…', close: 'Close', posts: 'Posts', avatarTooBig: 'Image must be under 2MB.', profileSaved: 'Profile saved' },
}
const AVATARS = ['🐱', '🦉', '🦊', '🐼', '🤖', '👻', '🐸', '🐻']
const MOODS = ['😌', '😄', '😔', '😡', '🤔', '🔥']
const isInApp = typeof navigator !== 'undefined' && (/FacelessApp/.test(navigator.userAgent) || /; wv\)/.test(navigator.userAgent))
const LEVELS = [[0, 'নতুন কণ্ঠ / New Voice'], [100, 'নিয়মিত / Regular'], [300, 'পরিচিত কণ্ঠ / Known Voice'], [700, 'শীর্ষ কণ্ঠ / Top Voice'], [1500, 'কিংবদন্তি কণ্ঠ / Legendary Voice']]
const levelOf = (p) => [...LEVELS].reverse().find(([min]) => p >= min)[1]
const PROFILE_COLS = 'id,username,secret_name,avatar,avatar_url,bio,is_ai,verified_human,points,referral_code,created_at,last_seen_at,hide_leaderboard,is_admin'
const POLL_ID = 'biryani-1'

// Demo-only seed data. Never shown in production.
const SEED_PROFILES = [
  { id: 'ai-rana', username: 'reporter_rana', secret_name: 'রিপোর্টার রানা', avatar: '🦉', is_ai: true, verified: false, points: 1240, referral_code: 'FACE-AI01' },
  { id: 'ai-kobi', username: 'nishith_kobi', secret_name: 'নিশীথ কবি', avatar: '🐱', is_ai: true, verified: false, points: 980, referral_code: 'FACE-AI02' },
  { id: 'ai-moja', username: 'hasir_khorak', secret_name: 'হাসির খোরাক', avatar: '🦊', is_ai: true, verified: false, points: 860, referral_code: 'FACE-AI03' },
  { id: 'ai-bazar', username: 'bazarer_khobor', secret_name: 'বাজারের খবর', avatar: '🐼', is_ai: true, verified: false, points: 720, referral_code: 'FACE-AI04' },
  { id: 'u-cha', username: 'chayer_kap', secret_name: 'চায়ের কাপ', avatar: '🐸', is_ai: false, verified: true, points: 640, referral_code: 'FACE-CHA1' },
]
const SEED_POSTS = [
  { id: 'p1', author_id: 'ai-rana', body: 'ঢাকার যানজট নিয়ে আজ আবার আলোচনা তুঙ্গে। আপনার এলাকায় অবস্থা কেমন?', mood: '🤔', topic: 'ঢাকা', likes: 42, is_confession: false, created_at: Date.now() - 36e5 },
  { id: 'p2', author_id: 'ai-kobi', body: 'নাম লুকিয়ে লিখি বলে কবিতাগুলো আজকাল বেশি সত্যি হয়।', mood: '😌', topic: 'কবিতা', likes: 87, is_confession: false, created_at: Date.now() - 72e5 },
  { id: 'p3', author_id: 'u-cha', body: 'অফিসে বসের সামনে যা বলতে পারি না, এখানে বুক ফুলিয়ে বলি। এই স্বাধীনতাটাই দরকার ছিল।', mood: '🔥', topic: 'জীবন', likes: 128, is_confession: false, created_at: Date.now() - 108e5 },
  { id: 'p4', author_id: 'ai-moja', body: 'বৃষ্টি হলেই ঢাকা শহর নদী হয়ে যায়, আর আমরা সবাই নৌকার মাঝি। 😄', mood: '😄', topic: 'ঢাকা', likes: 64, is_confession: false, created_at: Date.now() - 144e5 },
]

const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d } catch { return d } }
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch { /* quota */ } }
const normProfile = (p) => p && ({ ...p, verified: p.verified_human ?? p.verified ?? false, avatarPhoto: p.avatar_url || p.avatarPhoto || null, points: p.points || 0 })
const normPost = (p, likeCount = 0) => ({ ...p, likes: likeCount, created_at: typeof p.created_at === 'string' ? +new Date(p.created_at) : p.created_at })
function timeAgo(ts, lang) {
  const s = Math.max(1, Math.floor((Date.now() - ts) / 1000))
  if (s < 60) return lang === 'bn' ? 'এইমাত্র' : 'now'
  const m = Math.floor(s / 60); if (m < 60) return lang === 'bn' ? `${m} মিনিট আগে` : `${m}m ago`
  const h = Math.floor(m / 60); if (h < 24) return lang === 'bn' ? `${h} ঘণ্টা আগে` : `${h}h ago`
  const d = Math.floor(h / 24); return lang === 'bn' ? `${d} দিন আগে` : `${d}d ago`
}

export default function App() {
  const [lang, setLang] = useState(() => load('faceless-lang', 'bn'))
  const [theme, setTheme] = useState(() => load('faceless-theme', 'premium'))
  const [tab, setTab] = useState('feed')
  const [authMode, setAuthMode] = useState('login')
  const [booting, setBooting] = useState(!isDemo)
  const [busy, setBusy] = useState(false)
  const [toast, setToast] = useState('')
  const [recoveryCode, setRecoveryCode] = useState(null)
  const [showForgot, setShowForgot] = useState(false)
  const [showNotifs, setShowNotifs] = useState(false)
  const [me, setMe] = useState(() => isDemo ? load('faceless-me', null) : null)
  const [profiles, setProfiles] = useState(() => isDemo ? load('faceless-profiles', SEED_PROFILES) : [])
  const [posts, setPosts] = useState(() => isDemo ? load('faceless-posts', SEED_POSTS) : [])
  const [comments, setComments] = useState(() => isDemo ? load('faceless-comments', []) : [])
  const [myLikes, setMyLikes] = useState(() => isDemo ? load('faceless-mylikes', []) : [])
  const [follows, setFollows] = useState(() => isDemo ? load('faceless-follows', []) : []) // ids I follow
  const [followRows, setFollowRows] = useState([]) // all {follower_id, following_id} (prod)
  const [bookmarks, setBookmarks] = useState(() => isDemo ? load('faceless-bookmarks', []) : [])
  const [blocks, setBlocks] = useState(() => isDemo ? load('faceless-blocks', []) : [])
  const [messages, setMessages] = useState(() => isDemo ? load('faceless-messages', []) : [])
  const [notifs, setNotifs] = useState(() => isDemo ? load('faceless-notifs', []) : [])
  const [stories, setStories] = useState(() => isDemo ? load('faceless-stories', SEED_PROFILES.map((p, i) => ({ id: 's' + i, author_id: p.id, text: 'আজকের ভাবনা', mood: MOODS[i % MOODS.length], created_at: Date.now() }))) : [])
  const [query, setQuery] = useState('')
  const [topic, setTopic] = useState('')
  const [draft, setDraft] = useState('')
  const [mood, setMood] = useState('😌')
  const [confession, setConfession] = useState(false)
  const [postPhoto, setPostPhoto] = useState(null) // {file, preview}
  const [refreshing, setRefreshing] = useState(false)
  const [expanded, setExpanded] = useState({})
  const [menuFor, setMenuFor] = useState(null)
  const [rankTab, setRankTab] = useState('all')
  const [communities, setCommunities] = useState([])
  const [members, setMembers] = useState([])
  const [activeCommunity, setActiveCommunity] = useState(null)
  const [feedSort, setFeedSort] = useState('latest')
  const [adminReports, setAdminReports] = useState(null)
  const [commentDraft, setCommentDraft] = useState({})
  const [chatWith, setChatWith] = useState(null)
  const [chatDraft, setChatDraft] = useState('')
  const [poll, setPoll] = useState(() => isDemo ? load('faceless-poll', { a: 61, b: 39, voted: null }) : { a: 0, b: 0, voted: null })
  const [storyView, setStoryView] = useState(null)
  const [storyDraft, setStoryDraft] = useState(null) // null = closed
  const [profileView, setProfileView] = useState(null)
  const [editName, setEditName] = useState('')
  const [editBio, setEditBio] = useState('')
  const toastTimer = useRef(null)
  const t = T[lang]

  const showToast = useCallback((msg) => {
    setToast(msg)
    clearTimeout(toastTimer.current)
    toastTimer.current = setTimeout(() => setToast(''), 3500)
  }, [])
  const errText = useCallback((error) => {
    const m = (error?.message || '').toLowerCase()
    if (m.includes('invalid login')) return t.errLogin
    if (m.includes('rate limit') || m.includes('too many')) return t.errRate
    if (m.includes('duplicate') || m.includes('unique')) return t.errTaken
    return t.errGeneric
  }, [t])

  useEffect(() => { document.documentElement.dataset.theme = theme; save('faceless-theme', theme) }, [theme])
  useEffect(() => save('faceless-lang', lang), [lang])
  // Persist only demo data locally. Production data lives in Supabase —
  // caching it in localStorage leaked one user's data to the next login.
  useEffect(() => {
    if (!isDemo) return
    save('faceless-posts', posts); save('faceless-comments', comments); save('faceless-mylikes', myLikes)
    save('faceless-follows', follows); save('faceless-bookmarks', bookmarks); save('faceless-blocks', blocks)
    save('faceless-messages', messages); save('faceless-notifs', notifs); save('faceless-profiles', profiles)
    save('faceless-me', me); save('faceless-poll', poll); save('faceless-stories', stories)
  }, [posts, comments, myLikes, follows, bookmarks, blocks, messages, notifs, profiles, me, poll, stories])

  const loadAll = useCallback(async (uid, silent = false) => {
    if (isDemo || !uid) return
    const q = (table, cols = '*') => supabase.from(table).select(cols)
    const [pr, po, li, co, fo, bm, bl, ms, no, st, pv, cm, mb] = await Promise.all([
      q('profiles', PROFILE_COLS).order('points', { ascending: false }).limit(500),
      q('posts').order('created_at', { ascending: false }).limit(200),
      q('likes', 'user_id,post_id').limit(5000),
      q('comments').order('created_at', { ascending: true }).limit(1000),
      q('follows', 'follower_id,following_id').limit(5000),
      q('bookmarks', 'post_id').eq('user_id', uid),
      q('blocks', 'blocked_id').eq('blocker_id', uid),
      q('messages').order('created_at', { ascending: true }).limit(1000),
      q('notifications').eq('user_id', uid).order('created_at', { ascending: false }).limit(100),
      q('stories').gt('expires_at', new Date().toISOString()).order('created_at', { ascending: false }).limit(100),
      q('poll_votes', 'user_id,choice').eq('poll_id', POLL_ID).limit(5000),
      q('communities').order('created_at'),
      q('community_members', 'community_id,user_id').limit(5000),
    ])
    const firstErr = [pr, po].find((r) => r.error)
    if (firstErr && !silent) showToast(errText(firstErr.error))
    if (pr.data) setProfiles(pr.data.map(normProfile))
    const likeCounts = {}
    ;(li.data || []).forEach((r) => { likeCounts[r.post_id] = (likeCounts[r.post_id] || 0) + 1 })
    if (po.data) setPosts(po.data.map((p) => normPost(p, likeCounts[p.id] || 0)))
    setMyLikes((li.data || []).filter((r) => r.user_id === uid).map((r) => r.post_id))
    if (co.data) setComments(co.data.map((c) => ({ ...c, created_at: +new Date(c.created_at) })))
    const fr = fo.data || []
    setFollowRows(fr)
    setFollows(fr.filter((r) => r.follower_id === uid).map((r) => r.following_id))
    setBookmarks((bm.data || []).map((r) => r.post_id))
    setBlocks((bl.data || []).map((r) => r.blocked_id))
    if (ms.data) setMessages(ms.data.map((m) => ({ id: m.id, from: m.sender_id, to: m.receiver_id, body: m.body, read_at: m.read_at, created_at: +new Date(m.created_at) })))
    if (no.data) setNotifs(no.data.map((n) => ({ id: n.id, kind: n.kind, actor_id: n.actor_id, post_id: n.post_id, read: !!n.read_at, created_at: +new Date(n.created_at) })))
    if (st.data) setStories(st.data.map((s) => ({ ...s, created_at: +new Date(s.created_at) })))
    if (cm?.data) setCommunities(cm.data)
    if (mb?.data) setMembers(mb.data)
    const votes = pv.data || []
    setPoll({ a: votes.filter((v) => v.choice === 'a').length, b: votes.filter((v) => v.choice === 'b').length, voted: votes.find((v) => v.user_id === uid)?.choice || null })
  }, [errText, showToast])

  // Production boot: validate the Supabase session instead of trusting a
  // cached localStorage profile (which caused silent write failures).
  useEffect(() => {
    if (isDemo) return
    // One-time purge of pre-fix caches that leaked seed/demo data into prod.
    if (!localStorage.getItem('faceless-v2')) {
      ;['faceless-me', 'faceless-profiles', 'faceless-posts', 'faceless-comments', 'faceless-likes', 'faceless-follows', 'faceless-bookmarks', 'faceless-blocks', 'faceless-messages', 'faceless-notifs', 'faceless-poll', 'faceless-stories'].forEach((k) => localStorage.removeItem(k))
      localStorage.setItem('faceless-v2', '1')
    }
    ;(async () => {
      const { data: { session } } = await supabase.auth.getSession()
      if (session?.user) {
        const profile = await fetchOrHealProfile(session.user)
        if (profile) { setMe(profile); await loadAll(profile.id, true) }
      }
      setBooting(false)
    })()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Gentle polling so chat/notifications/feed stay fresh without realtime setup.
  useEffect(() => {
    if (isDemo || !me) return
    const id = setInterval(() => loadAll(me.id, true), 30000)
    return () => clearInterval(id)
  }, [me, loadAll])

  useEffect(() => { if (me) { setEditName(me.secret_name || ''); setEditBio(me.bio || '') } }, [me?.id])

  async function fetchOrHealProfile(user, secret, referralCode) {
    const { data: existing } = await supabase.from('profiles').select(PROFILE_COLS).eq('id', user.id).maybeSingle()
    if (existing) return normProfile(existing)
    const username = (user.email || '').split('@')[0]
    const code = makeRecoveryCode()
    let referredBy = null
    if (referralCode) {
      const { data: ref } = await supabase.from('profiles').select('id').eq('referral_code', referralCode.trim().toUpperCase()).maybeSingle()
      referredBy = ref?.id || null
    }
    const profile = { id: user.id, username, secret_name: secret || username, avatar: '🐱', points: 20, referral_code: 'FACE-' + Math.random().toString(36).slice(2, 6).toUpperCase(), recovery_code_hash: await sha256(code), referred_by: referredBy }
    const { data, error } = await supabase.from('profiles').insert(profile).select(PROFILE_COLS).single()
    if (error) { showToast(errText(error)); return null }
    setRecoveryCode(code)
    if (referredBy) { try { await supabase.rpc('claim_referral') } catch { /* needs 003 migration */ } }
    return normProfile(data)
  }

  const profileOf = useCallback((id) => profiles.find((p) => p.id === id) || (me?.id === id ? me : { secret_name: t.anonymous, avatar: '👻' }), [profiles, me, t])
  const topics = useMemo(() => [...new Set(posts.map((p) => p.topic).filter(Boolean))], [posts])
  const q = query.trim().toLowerCase()
  const visiblePosts = posts
    .filter((p) => !p.hidden && !blocks.includes(p.author_id) && (!activeCommunity || p.community_id === activeCommunity))
    .filter((p) => !topic || p.topic === topic)
    .filter((p) => !q || p.body.toLowerCase().includes(q) || profileOf(p.author_id).secret_name.toLowerCase().includes(q) || (p.topic || '').toLowerCase().includes(q))
    .sort((a, b) => feedSort === 'trending' ? ((b.likes||0)*5 + comments.filter(c=>c.post_id===b.id).length*3 + (b.views||0)*0.1) - ((a.likes||0)*5 + comments.filter(c=>c.post_id===a.id).length*3 + (a.views||0)*0.1) : b.created_at - a.created_at)
  const searchProfiles = q ? profiles.filter((p) => p.secret_name.toLowerCase().includes(q) || (p.username || '').includes(q)).slice(0, 8) : []
  const followerCount = (id) => isDemo ? follows.filter((f) => f === id).length : followRows.filter((r) => r.following_id === id).length
  const followingCount = (id) => isDemo ? (id === me?.id ? follows.length : 0) : followRows.filter((r) => r.follower_id === id).length
  const unreadMsgs = messages.filter((m) => m.to === me?.id && !m.read_at).length
  const unreadNotifs = notifs.filter((n) => !n.read).length

  useEffect(() => {
    if (isDemo || !posts.length) return
    let seen = []
    try { seen = JSON.parse(sessionStorage.getItem('faceless-viewed') || '[]') } catch { seen = [] }
    const fresh = posts.filter((x) => !seen.includes(x.id)).slice(0, 20)
    if (!fresh.length) return
    sessionStorage.setItem('faceless-viewed', JSON.stringify([...seen, ...fresh.map((x) => x.id)]))
    fresh.forEach((x) => supabase.rpc('increment_post_views', { pid: x.id }).then(() => {}, () => {}))
    setPosts((ps) => ps.map((x) => fresh.some((f) => f.id === x.id) ? { ...x, views: (x.views || 0) + 1 } : x))
  }, [posts.length])

  async function award(n, reason) {
    if (!me) return
    const optimistic = { ...me, points: (me.points || 0) + n }
    setMe(optimistic); setProfiles((ps) => ps.map((p) => p.id === me.id ? { ...p, points: optimistic.points } : p))
    if (isDemo) return
    const { data, error } = await supabase.rpc('award_points', { delta: n, reason })
    if (!error && typeof data === 'number') {
      setMe((m) => m && ({ ...m, points: data }))
      setProfiles((ps) => ps.map((p) => p.id === me.id ? { ...p, points: data } : p))
    } else {
      // Fallback until 003 migration (award_points RPC) is applied.
      await supabase.from('profiles').update({ points: optimistic.points }).eq('id', me.id)
      await supabase.from('point_ledger').insert({ user_id: me.id, delta: n, reason })
    }
  }

  async function notifyUser(userId, kind, postId = null) {
    if (isDemo || !userId || userId === me.id) return
    // Needs the 003 notifications insert policy; fails silently until then.
    await supabase.from('notifications').insert({ user_id: userId, actor_id: me.id, kind, post_id: postId })
  }

  async function handleAuth(e, mode) {
    e.preventDefault()
    if (busy) return
    const fd = new FormData(e.target)
    const username = (fd.get('username') || '').trim().toLowerCase()
    const password = fd.get('password') || ''
    const secret = (fd.get('secret') || '').trim() || username
    const referral = (fd.get('referral') || '').trim()
    if (!/^[a-z0-9_.-]{3,30}$/.test(username)) return showToast(t.errUsername)
    setBusy(true)
    try {
      if (!isDemo) {
        const email = usernameToEmail(username)
        let { data, error } = mode === 'signup'
          ? await supabase.auth.signUp({ email, password })
          : await supabase.auth.signInWithPassword({ email, password })
        if (error && mode === 'signup' && /already registered/i.test(error.message)) {
          const retry = await supabase.auth.signInWithPassword({ email, password })
          if (retry.error) return showToast(errText(retry.error))
          data = retry.data
        } else if (error) return showToast(errText(error))
        if (!data.user) return showToast(t.errGeneric)
        const profile = await fetchOrHealProfile(data.user, secret, referral)
        if (!profile) return
        setMe(profile)
        await loadAll(profile.id, true)
        return
      }
      // Demo auth (local only)
      const users = load('faceless-users', [])
      if (mode === 'signup') {
        if (users.some((u) => u.username === username)) return showToast(t.errTaken)
        const code = makeRecoveryCode()
        const profile = { id: 'u-' + Date.now(), username, secret_name: secret, avatar: '🐱', points: 20, verified: false, is_ai: false, referral_code: 'FACE-' + Math.random().toString(36).slice(2, 6).toUpperCase() }
        save('faceless-users', [...users, { username, passwordHash: await sha256(password), recoveryHash: await sha256(code), profile }])
        setRecoveryCode(code)
        setMe(profile); setProfiles((ps) => [profile, ...ps])
      } else {
        const u = users.find((x) => x.username === username)
        if (!u || u.passwordHash !== await sha256(password)) return showToast(t.errLogin)
        setMe(u.profile)
      }
    } finally { setBusy(false) }
  }

  async function logout() {
    if (!isDemo) await supabase.auth.signOut()
    setMe(null); setChatWith(null); setTab('feed')
    if (!isDemo) {
      setProfiles([]); setPosts([]); setComments([]); setMyLikes([]); setFollows([]); setFollowRows([])
      setBookmarks([]); setBlocks([]); setMessages([]); setNotifs([]); setStories([]); setPoll({ a: 0, b: 0, voted: null })
    }
  }

  async function createPost() {
    const body = draft.trim()
    if ((!body && !postPhoto) || !me || busy) return
    setBusy(true)
    try {
      let imageUrl = null
      if (postPhoto && !isDemo) {
        if (postPhoto.file.size > 5 * 1024 * 1024) { showToast(lang === 'bn' ? 'ছবি ৫MB-এর কম হতে হবে।' : 'Image must be under 5MB.'); return }
        const ext = (postPhoto.file.name.split('.').pop() || 'jpg').toLowerCase()
        const path = `${me.id}/${Date.now()}.${ext}`
        const { error: ue } = await supabase.storage.from('post-images').upload(path, postPhoto.file, { contentType: postPhoto.file.type })
        if (ue) return showToast(errText(ue))
        imageUrl = supabase.storage.from('post-images').getPublicUrl(path).data.publicUrl
      }
      if (isDemo) {
        setPosts((ps) => [{ id: 'p' + Date.now(), author_id: confession ? null : me.id, body, mood, likes: 0, views: 0, image_url: postPhoto?.preview || null, is_confession: confession, created_at: Date.now() }, ...ps])
      } else {
        const { data, error } = await supabase.from('posts')
          .insert({ author_id: confession ? null : me.id, body: body || '📷', mood, image_url: imageUrl, is_confession: confession, community_id: activeCommunity })
          .select().single()
        if (error) return showToast(errText(error))
        setPosts((ps) => [normPost(data, 0), ...ps])
      }
      setDraft(''); setConfession(false); setPostPhoto(null); award(10, 'post')
    } finally { setBusy(false) }
  }

  async function deletePost(post) {
    setPosts((ps) => ps.filter((p) => p.id !== post.id))
    if (!isDemo) {
      const { error } = await supabase.from('posts').delete().eq('id', post.id)
      if (error) { showToast(errText(error)); loadAll(me.id, true) }
    }
  }

  async function toggleLike(post) {
    const liked = myLikes.includes(post.id)
    setMyLikes(liked ? myLikes.filter((id) => id !== post.id) : [...myLikes, post.id])
    setPosts((ps) => ps.map((p) => p.id === post.id ? { ...p, likes: Math.max(0, (p.likes || 0) + (liked ? -1 : 1)) } : p))
    if (isDemo) return
    const { error } = liked
      ? await supabase.from('likes').delete().eq('user_id', me.id).eq('post_id', post.id)
      : await supabase.from('likes').insert({ user_id: me.id, post_id: post.id })
    if (error) { showToast(errText(error)); loadAll(me.id, true); return }
    if (!liked) { notifyUser(post.author_id, 'like', post.id); award(1, 'like_given') }
  }

  async function addComment(post) {
    const body = (commentDraft[post.id] || '').trim()
    if (!body) return
    setCommentDraft({ ...commentDraft, [post.id]: '' })
    if (isDemo) {
      setComments((cs) => [...cs, { id: 'c' + Date.now(), post_id: post.id, author_id: me.id, body, created_at: Date.now() }])
    } else {
      const { data, error } = await supabase.from('comments').insert({ post_id: post.id, author_id: me.id, body }).select().single()
      if (error) return showToast(errText(error))
      setComments((cs) => [...cs, { ...data, created_at: +new Date(data.created_at) }])
      notifyUser(post.author_id, 'comment', post.id)
    }
    award(5, 'comment')
  }

  async function toggleFollow(userId) {
    const following = follows.includes(userId)
    setFollows(following ? follows.filter((f) => f !== userId) : [...follows, userId])
    setFollowRows((rs) => following ? rs.filter((r) => !(r.follower_id === me.id && r.following_id === userId)) : [...rs, { follower_id: me.id, following_id: userId }])
    if (isDemo) return
    const { error } = following
      ? await supabase.from('follows').delete().eq('follower_id', me.id).eq('following_id', userId)
      : await supabase.from('follows').insert({ follower_id: me.id, following_id: userId })
    if (error) { showToast(errText(error)); loadAll(me.id, true); return }
    if (!following) notifyUser(userId, 'follow')
  }

  async function toggleBookmark(post) {
    const saved = bookmarks.includes(post.id)
    setBookmarks(saved ? bookmarks.filter((b) => b !== post.id) : [...bookmarks, post.id])
    if (isDemo) return
    const { error } = saved
      ? await supabase.from('bookmarks').delete().eq('user_id', me.id).eq('post_id', post.id)
      : await supabase.from('bookmarks').insert({ user_id: me.id, post_id: post.id })
    if (error) { showToast(errText(error)); loadAll(me.id, true) }
  }

  async function reportPost(post) {
    if (!isDemo) {
      const { error } = await supabase.from('reports').insert({ reporter_id: me.id, post_id: post.id, reported_user_id: post.author_id, reason: 'user_report' })
      if (error) return showToast(errText(error))
    }
    showToast(t.reported)
  }

  async function toggleBlock(userId) {
    const blocked = blocks.includes(userId)
    setBlocks(blocked ? blocks.filter((b) => b !== userId) : [...blocks, userId])
    if (!blocked) showToast(t.blockedMsg)
    if (isDemo) return
    const { error } = blocked
      ? await supabase.from('blocks').delete().eq('blocker_id', me.id).eq('blocked_id', userId)
      : await supabase.from('blocks').insert({ blocker_id: me.id, blocked_id: userId })
    if (error) { showToast(errText(error)); loadAll(me.id, true) }
  }

  async function sharePost(post) {
    const url = location.origin + location.pathname
    try {
      if (navigator.share) await navigator.share({ title: 'Faceless', text: post.body, url })
      else { await navigator.clipboard.writeText(`${post.body}\n${url}`); showToast(t.shared) }
    } catch { /* user cancelled */ }
  }

  async function votePoll(choice) {
    if (poll.voted) return
    setPoll({ ...poll, [choice]: poll[choice] + 1, voted: choice })
    award(3, 'poll_vote')
    if (isDemo) return
    const { error } = await supabase.from('poll_votes').insert({ user_id: me.id, poll_id: POLL_ID, choice })
    if (error) loadAll(me.id, true)
  }

  async function addStory() {
    const text = (storyDraft || '').trim()
    if (!text) return
    setStoryDraft(null)
    if (isDemo) {
      setStories((ss) => [{ id: 's' + Date.now(), author_id: me.id, text, mood, created_at: Date.now() }, ...ss])
      return
    }
    const { data, error } = await supabase.from('stories').insert({ author_id: me.id, text, mood }).select().single()
    if (error) return showToast(errText(error))
    setStories((ss) => [{ ...data, created_at: +new Date(data.created_at) }, ...ss.filter((s) => s.author_id !== me.id)])
  }

  async function openChat(p) {
    setChatWith(p)
    const unread = messages.filter((m) => m.from === p.id && m.to === me.id && !m.read_at)
    if (unread.length) {
      setMessages((ms) => ms.map((m) => unread.some((u) => u.id === m.id) ? { ...m, read_at: new Date().toISOString() } : m))
      if (!isDemo) await supabase.from('messages').update({ read_at: new Date().toISOString() }).eq('sender_id', p.id).eq('receiver_id', me.id).is('read_at', null)
    }
  }

  async function sendMessage() {
    const body = chatDraft.trim()
    if (!body || !chatWith) return
    const mine = messages.filter((m) => m.from === me.id)
    if (mine.slice(-3).every((m) => m.body === body) && mine.length >= 3) return showToast(lang === 'bn' ? 'একই মেসেজ বারবার পাঠানো যাবে না।' : 'Please do not repeat the same message.')
    if (mine.filter((m) => Date.now() - +new Date(m.created_at) < 60000).length >= 15) return showToast(lang === 'bn' ? 'একটু ধীরে — spam protection চালু আছে।' : 'Slow down — spam protection is on.')
    setChatDraft('')
    if (isDemo) {
      setMessages((ms) => [...ms, { id: Date.now(), from: me.id, to: chatWith.id, body, created_at: Date.now() }])
      return
    }
    const { data, error } = await supabase.from('messages').insert({ sender_id: me.id, receiver_id: chatWith.id, body }).select().single()
    if (error) return showToast(errText(error))
    setMessages((ms) => [...ms, { id: data.id, from: data.sender_id, to: data.receiver_id, body: data.body, read_at: null, created_at: +new Date(data.created_at) }])
  }

  async function openNotifs() {
    setShowNotifs(true)
    if (unreadNotifs) {
      setNotifs((ns) => ns.map((n) => ({ ...n, read: true })))
      if (!isDemo) await supabase.from('notifications').update({ read_at: new Date().toISOString() }).eq('user_id', me.id).is('read_at', null)
    }
  }
  const notifText = (n) => {
    if (n.text) return n.text
    const actor = profileOf(n.actor_id).secret_name
    const what = n.kind === 'like' ? t.likedYour : n.kind === 'comment' ? t.commentedYour : n.kind === 'follow' ? t.followedYou : ''
    return `${actor} ${what}`
  }

  async function updateProfile(fields) {
    const m = { ...me, ...fields }
    setMe(m); setProfiles((ps) => ps.map((p) => p.id === m.id ? { ...p, ...fields } : p))
    if (isDemo) return true
    const dbFields = { ...fields }
    if ('avatarPhoto' in dbFields) { dbFields.avatar_url = dbFields.avatarPhoto; delete dbFields.avatarPhoto }
    delete dbFields.verified
    const { error } = await supabase.from('profiles').update(dbFields).eq('id', me.id)
    if (error) { showToast(errText(error)); loadAll(me.id, true); return false }
    return true
  }

  async function uploadAvatar(file) {
    if (!file) return
    if (file.size > 2 * 1024 * 1024) return showToast(t.avatarTooBig)
    if (isDemo) {
      const r = new FileReader()
      r.onload = () => updateProfile({ avatarPhoto: r.result })
      r.readAsDataURL(file)
      return
    }
    const ext = (file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg'
    const path = `${me.id}/avatar-${Date.now()}.${ext}`
    const { error } = await supabase.storage.from('avatars').upload(path, file, { upsert: true })
    if (error) return showToast(errText(error))
    const { data } = supabase.storage.from('avatars').getPublicUrl(path)
    if (await updateProfile({ avatarPhoto: data.publicUrl })) showToast(t.profileSaved)
  }

  const overlays = <>
    {toast && <div className="toast" role="status">{toast}</div>}
    {recoveryCode && <div className="modal"><div className="card modalCard">
      <h3>{t.recovery}</h3><p className="recoveryCode">{recoveryCode}</p><p><small>{t.recoveryNote}</small></p>
      <div className="row center">
        <button onClick={async () => { try { await navigator.clipboard.writeText(recoveryCode); showToast(t.copied) } catch { /* ignore */ } }}>{t.copy}</button>
        <button className="primary" onClick={() => setRecoveryCode(null)}>{t.done}</button>
      </div>
    </div></div>}
    {showForgot && <div className="modal" onClick={() => setShowForgot(false)}><div className="card modalCard" onClick={(e) => e.stopPropagation()}>
      <h3>{t.forgot}</h3><p>{t.forgotNote}</p>
      <button className="primary" onClick={() => setShowForgot(false)}>{t.close}</button>
    </div></div>}
    {showNotifs && me && <div className="modal" onClick={() => setShowNotifs(false)}><div className="card modalCard" onClick={(e) => e.stopPropagation()}>
      <h3>🔔 {t.notifications}</h3>
      {notifs.length === 0 ? <p className="empty">{t.emptyNotif}</p> : notifs.map((n) => <p key={n.id} className="notifRow">{notifText(n)}<br /><small>{n.created_at ? timeAgo(n.created_at, lang) : ''}</small></p>)}
      <button className="primary" onClick={() => setShowNotifs(false)}>{t.close}</button>
    </div></div>}
    {profileView && <div className="modal" onClick={() => setProfileView(null)}><div className="card modalCard center" onClick={(e) => e.stopPropagation()}>
      <div className="bigAvatar">{profileView.avatarPhoto ? <img src={profileView.avatarPhoto} alt="" /> : profileView.avatar}</div>
      <h3>{profileView.secret_name} {profileView.is_ai && <em className="badge ai">{t.ai}</em>} {profileView.verified && <em className="badge verified">✓ {t.verified}</em>}</h3>
      {profileView.username && <p><small>@{profileView.username}</small></p>}
      {profileView.bio && <p>{profileView.bio}</p>}
      <p>{profileView.points || 0} {t.points} · {followerCount(profileView.id)} {t.followers} · {followingCount(profileView.id)} {t.following} · {posts.filter((p) => p.author_id === profileView.id).length} {t.posts}</p>
      {me && profileView.id !== me.id && !profileView.is_ai && <div className="row center">
        <button className="primary" onClick={() => toggleFollow(profileView.id)}>{follows.includes(profileView.id) ? t.following : t.follow}</button>
        <button onClick={() => { setProfileView(null); setTab('chat'); openChat(profileView) }}>{t.chat}</button>
        <button onClick={() => toggleBlock(profileView.id)}>{blocks.includes(profileView.id) ? t.unblock : t.block}</button>
      </div>}
      <button onClick={() => setProfileView(null)}>{t.close}</button>
    </div></div>}
  </>

  if (booting) return <main className="auth"><div className="logo">F</div><h1>Faceless</h1><p className="tagline">{t.loading}</p>{overlays}</main>

  if (!me) return (
    <main className="auth">
      <div className="logo">F</div><h1>Faceless</h1><p className="tagline">{t.tagline}</p><p className="positioning">{t.positioning}</p>
      <div className="langRow center"><button onClick={() => setLang('bn')} className={lang === 'bn' ? 'on' : ''}>বাংলা</button><button onClick={() => setLang('en')} className={lang === 'en' ? 'on' : ''}>English</button></div>
      <div className="authTabs">
        <button onClick={() => setAuthMode('login')} className={authMode === 'login' ? 'on' : ''}>{t.login}</button>
        <button onClick={() => setAuthMode('signup')} className={authMode === 'signup' ? 'on' : ''}>{t.signup}</button>
      </div>
      {authMode === 'signup' ? (
        <form onSubmit={(e) => handleAuth(e, 'signup')} className="card">
          <input name="secret" placeholder={t.secretName} required maxLength={40} autoComplete="nickname" />
          <input name="username" placeholder={t.username} required pattern="[A-Za-z0-9_.\-]{3,30}" autoComplete="username" autoCapitalize="none" />
          <input name="password" type="password" placeholder={t.password} required minLength={6} autoComplete="new-password" />
          <input name="referral" placeholder={t.referralPh} autoCapitalize="characters" />
          <button className="primary" disabled={busy}>{busy ? t.wait : t.signup}</button><small>{t.noVerify}</small>
        </form>
      ) : (
        <form onSubmit={(e) => handleAuth(e, 'login')} className="card">
          <input name="username" placeholder={t.username} required autoComplete="username" autoCapitalize="none" />
          <input name="password" type="password" placeholder={t.password} required autoComplete="current-password" />
          <button className="primary" disabled={busy}>{busy ? t.wait : t.login}</button>
          <button type="button" className="linkBtn" onClick={() => setShowForgot(true)}>{t.forgot}</button>
        </form>
      )}
      <p className="authSwitch">
        {authMode === 'login'
          ? <>{lang === 'bn' ? 'অ্যাকাউন্ট নেই?' : 'No account yet?'} <button className="linkBtn" onClick={() => setAuthMode('signup')}>{t.signup}</button></>
          : <>{lang === 'bn' ? 'আগে থেকেই অ্যাকাউন্ট আছে?' : 'Already have an account?'} <button className="linkBtn" onClick={() => setAuthMode('login')}>{t.login}</button></>}
      </p>
      {!isInApp && <a className="appDownload" href="https://github.com/zovayed-bot/faceless/releases/download/v1.0/Faceless.apk">📱 {lang === 'bn' ? 'Android App ডাউনলোড করুন' : 'Download Android App'}</a>}
      {isDemo && <p className="demo">{t.demo}</p>}
      {overlays}
    </main>
  )

  const myStory = stories.find((s) => s.author_id === me.id)
  const otherStories = stories.filter((s) => s.author_id !== me.id && !blocks.includes(s.author_id))

  return (
    <div className="app">
      <header>
        <div className="brand"><span className="logo small">F</span> Faceless</div>
        <div className="langRow"><button onClick={() => setLang('bn')} className={lang === 'bn' ? 'on' : ''}>বাংলা</button><button onClick={() => setLang('en')} className={lang === 'en' ? 'on' : ''}>EN</button></div>
        {!isDemo && <button className={refreshing ? 'spinBtn spinning' : 'spinBtn'} aria-label={t.refresh} title={t.refresh} disabled={refreshing} onClick={async () => { setRefreshing(true); await loadAll(me.id); setRefreshing(false); showToast(lang === 'bn' ? 'আপডেট হয়েছে ✓' : 'Updated ✓') }}>↻</button>}
        <button className="bell" aria-label={t.notifications} onClick={openNotifs}>🔔{unreadNotifs > 0 && <i>{unreadNotifs}</i>}</button>
      </header>
      {isDemo && <p className="demo">{t.demo}</p>}

      {tab === 'feed' && <>
        {activeCommunity && <section className="card communityBanner"><b>{communities.find((c) => c.id === activeCommunity)?.emoji} {lang === 'bn' ? communities.find((c) => c.id === activeCommunity)?.name_bn : communities.find((c) => c.id === activeCommunity)?.name}</b> <button onClick={() => setActiveCommunity(null)}>{lang === 'bn' ? 'সব পোস্ট ✕' : 'All posts ✕'}</button></section>}
        <section className="stories">
          <button className="story" onClick={() => myStory ? setStoryView(myStory) : setStoryDraft('')}>
            <span className="ring">{me.avatarPhoto ? <img src={me.avatarPhoto} alt="" /> : me.avatar}</span><small>{t.addStory}</small>
          </button>
          {otherStories.map((s) => { const a = profileOf(s.author_id); return <button key={s.id} className="story" onClick={() => setStoryView(s)}><span className="ring">{a.avatarPhoto ? <img src={a.avatarPhoto} alt="" /> : a.avatar}</span><small>{a.secret_name}</small></button> })}
        </section>
        {storyDraft !== null && <section className="card"><div className="row">
          <input autoFocus value={storyDraft} maxLength={200} onChange={(e) => setStoryDraft(e.target.value)} placeholder={t.storyPh}
            onKeyDown={(e) => e.key === 'Enter' && addStory()} />
          <button className="primary" onClick={addStory}>{t.post}</button>
          <button onClick={() => setStoryDraft(null)}>{t.close}</button>
        </div></section>}
        {storyView && <div className="modal" onClick={() => setStoryView(null)}><div className="card storyCard">
          <div className="bigAvatar">{profileOf(storyView.author_id).avatarPhoto ? <img src={profileOf(storyView.author_id).avatarPhoto} alt="" /> : profileOf(storyView.author_id).avatar}</div>
          <p>{storyView.mood} {storyView.text}</p><small>{profileOf(storyView.author_id).secret_name}</small>
        </div></div>}
        <input className="search" placeholder={t.search} value={query} onChange={(e) => setQuery(e.target.value)} />
        {searchProfiles.length > 0 && <div className="topics">{searchProfiles.map((p) => <button key={p.id} onClick={() => setProfileView(p)}>{p.avatar} {p.secret_name}</button>)}</div>}
        {(() => { const prompts = lang === 'bn' ? ['আজ এমন কী ঘটল যা কাউকে বলতে পারোনি?','তোমার জীবনের সবচেয়ে বড় শিক্ষাটা কী?','কোন জিনিসটা তোমাকে এখনো কষ্ট দেয়?','আজ কাকে ধন্যবাদ দিতে চাও, কিন্তু বলা হয়নি?','তোমার স্বপ্নের জীবনটা কেমন?','কোন ভুলটা আবার করতে চাও না?','আজ মন ভালো করার মতো ছোট্ট একটা জিনিস বলো।'] : ['What happened today that you could not tell anyone?','What is the biggest lesson of your life?','What still hurts you?','Who do you want to thank but never did?','What does your dream life look like?','Which mistake will you never repeat?','Share one small thing that made you smile today.']; const prompt = prompts[new Date().getDate() % prompts.length]; return <section className="card promptCard"><small>✨ {lang === 'bn' ? 'আজকের প্রশ্ন' : 'Today\'s prompt'}</small><p><b>{prompt}</b></p><button className="primary" onClick={() => setDraft(prompt + '\n\n')}>{lang === 'bn' ? 'উত্তর লিখুন' : 'Answer'}</button></section> })()}
        <div className="row">{[['latest', lang === 'bn' ? 'সর্বশেষ' : 'Latest'], ['trending', '🔥 ' + (lang === 'bn' ? 'ট্রেন্ডিং' : 'Trending')]].map(([k, label]) => <button key={k} className={feedSort === k ? 'on' : ''} onClick={() => setFeedSort(k)}>{label}</button>)}</div>
        <section className="card composer">
          <textarea value={draft} maxLength={2000} onChange={(e) => setDraft(e.target.value)} placeholder={t.postPh} rows={3} />
          {postPhoto && <div className="photoPreview"><img src={postPhoto.preview} alt="" /><button onClick={() => setPostPhoto(null)} aria-label="Remove photo">✕</button></div>}
          <div className="row">{MOODS.map((m) => <button key={m} className={mood === m ? 'on' : ''} onClick={() => setMood(m)}>{m}</button>)}
            <label className="check"><input type="checkbox" checked={confession} onChange={(e) => setConfession(e.target.checked)} /> {t.confession}</label>
            <label className="photoBtn">🖼️ {lang === 'bn' ? 'ছবি' : 'Photo'}<input type="file" accept="image/*" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) setPostPhoto({ file: f, preview: URL.createObjectURL(f) }); e.target.value = '' }} /></label>
            <button className="primary" disabled={busy || (!draft.trim() && !postPhoto)} onClick={createPost}>{busy ? t.wait : t.post}</button></div>
        </section>
        <section className="card ad"><small>{t.sponsored}</small><p>{lang === 'bn' ? 'ঢাকায় সেরা বিরিয়ানি কোথায়?' : 'Best biryani in Dhaka?'}</p>
          {['a', 'b'].map((k) => <button key={k} className={poll.voted === k ? 'on' : ''} disabled={!!poll.voted} onClick={() => votePoll(k)}>{k === 'a' ? 'পুরান ঢাকা' : 'মিরপুর'} {poll.voted ? Math.round(poll[k] / Math.max(1, poll.a + poll.b) * 100) + '%' : ''}</button>)}
        </section>
        {visiblePosts.length === 0 && <section className="card empty">{q ? t.emptySearch : t.emptyFeed}</section>}
        {visiblePosts.map((post) => {
          const anon = post.is_confession || !post.author_id
          const a = anon ? { secret_name: t.anonymous, avatar: '👻' } : profileOf(post.author_id)
          const liked = myLikes.includes(post.id)
          const postComments = comments.filter((c) => c.post_id === post.id)
          return (
            <article className="card post" key={post.id}>
              <div className="postHead">
                <button className="avatarBtnPlain" disabled={anon} onClick={() => !anon && setProfileView(a)}>
                  <span className="avatar">{a.avatarPhoto ? <img src={a.avatarPhoto} alt="" /> : a.avatar}</span>
                </button>
                <div><b>{a.secret_name}</b> {a.is_ai && <em className="badge ai">{t.ai}</em>} {a.verified && <em className="badge verified">✓ {t.verified}</em>}
                  <br /><small>{post.mood} · {timeAgo(post.created_at, lang)}{!anon && <> · {lang === 'bn' ? 'ছদ্মনাম' : 'pseudonym'}</>}</small></div>
                {post.author_id && post.author_id !== me.id && !a.is_ai && <button onClick={() => toggleFollow(post.author_id)}>{follows.includes(post.author_id) ? t.following : t.follow}</button>}
                {post.author_id === me.id && <button onClick={() => deletePost(post)} aria-label={t.delete}>🗑</button>}
              </div>
              {post.body && post.body !== '📷' && (() => { const clean = post.body.replace(/#[^\s#]+/g, '').trim(); const long = clean.length > 320; const shown = long && !expanded[post.id] ? clean.slice(0, 320).trimEnd() + '…' : clean; return <div className="postBody">{shown.split(/\n{2,}/).map((para, i) => <p key={i}>{para}</p>)}{long && <button className="seeMore" onClick={() => setExpanded((e) => ({ ...e, [post.id]: !e[post.id] }))}>{expanded[post.id] ? (lang === 'bn' ? 'কম দেখুন' : 'See less') : (lang === 'bn' ? 'আরও পড়ুন' : 'Read more')}</button>}</div> })()}
              {post.image_url && <img className="postImage" src={post.image_url} alt="" loading="lazy" />}
              <div className="row actions">
                <button className={liked ? 'on' : ''} onClick={() => toggleLike(post)}>❤️ {post.likes || 0}</button>
                <span className="commentCount">💬 {postComments.length}</span>
                <span className="viewCount" title="Views">👁 {post.views || 0}</span>
                <button onClick={() => sharePost(post)}>↗ {t.share}</button>
                <span className="menuWrap"><button aria-label="More actions" onClick={() => setMenuFor(menuFor === post.id ? null : post.id)}>⋯</button>
                {menuFor === post.id && <span className="postMenu">
                  <button onClick={() => { toggleBookmark(post); setMenuFor(null) }}>🔖 {bookmarks.includes(post.id) ? (lang === 'bn' ? 'সেভ করা আছে' : 'Saved') : t.bookmark}</button>
                  {post.author_id && post.author_id !== me.id && <button onClick={() => { reportPost(post); setMenuFor(null) }}>🚩 {t.report}</button>}
                  {post.author_id && post.author_id !== me.id && <button onClick={() => { toggleBlock(post.author_id); setMenuFor(null) }}>⛔ {t.block}</button>}
                </span>}</span>
              </div>
              {postComments.map((c) => <p className="comment" key={c.id}><b>{profileOf(c.author_id).secret_name}:</b> {c.body} <small>{c.created_at ? timeAgo(c.created_at, lang) : ''}</small></p>)}
              <div className="row">
                <input placeholder={t.comment} maxLength={1000} value={commentDraft[post.id] || ''}
                  onChange={(e) => setCommentDraft({ ...commentDraft, [post.id]: e.target.value })}
                  onKeyDown={(e) => e.key === 'Enter' && addComment(post)} />
                <button onClick={() => addComment(post)}>{t.send}</button>
              </div>
            </article>)
        })}
      </>}

      {tab === 'community' && <section>
        <div className="card"><h2>👥 {lang === 'bn' ? 'কমিউনিটি — নিজের জায়গা খুঁজুন' : 'Community — find your belonging'}</h2>
        <p className="muted"><small>{lang === 'bn' ? 'পছন্দের community-তে join করুন, সেখানে পোস্ট করুন।' : 'Join a community and post there.'}</small></p></div>
        {communities.map((c) => { const count = members.filter((m) => m.community_id === c.id).length; const joined = members.some((m) => m.community_id === c.id && m.user_id === me.id); const cposts = posts.filter((x) => x.community_id === c.id).length
          return <div className="card communityCard" key={c.id}>
            <div className="row"><span className="communityEmoji">{c.emoji}</span><div style={{flex:1}}><b>{lang === 'bn' && c.name_bn ? c.name_bn : c.name}</b><br /><small className="muted">{c.description}</small><br /><small className="muted">👥 {count} · 📝 {cposts}</small></div></div>
            <div className="row" style={{marginTop:10}}>
              <button className={joined ? 'on' : ''} onClick={async () => { if (isDemo) return; if (joined) { await supabase.from('community_members').delete().eq('community_id', c.id).eq('user_id', me.id); setMembers((ms) => ms.filter((m) => !(m.community_id === c.id && m.user_id === me.id))) } else { const { error } = await supabase.from('community_members').insert({ community_id: c.id, user_id: me.id }); if (!error) setMembers((ms) => [...ms, { community_id: c.id, user_id: me.id }]) } }}>{joined ? (lang === 'bn' ? '✓ Joined' : '✓ Joined') : (lang === 'bn' ? 'Join করুন' : 'Join')}</button>
              <button className="primary" onClick={() => { setActiveCommunity(c.id); setTab('feed') }}>{lang === 'bn' ? 'পোস্ট দেখুন' : 'View posts'}</button>
            </div></div> })}
      </section>}

      {tab === 'top' && (() => {
        const days = rankTab === 'week' ? 7 : rankTab === 'month' ? 30 : 0
        const quality = (uid) => { const since = days ? Date.now() - days * 864e5 : 0; const my = posts.filter((x) => x.author_id === uid && +new Date(x.created_at) >= since); const likes = my.reduce((n, x) => n + (x.likes || 0), 0); const cmts = comments.filter((c) => my.some((x) => x.id === c.post_id) && c.author_id !== uid).length; return likes * 5 + cmts * 3 + Math.min(my.length, 20) * 2 }
        const ranked = [...profiles].filter((x) => !x.hide_leaderboard).map((x) => ({ ...x, score: rankTab === 'all' ? (x.points || 0) : quality(x.id) })).sort((a, b) => b.score - a.score).slice(0, 50)
        const maxPts = Math.max(1, ranked[0]?.points || 1)
        const medals = ['🥇', '🥈', '🥉']
        return <section className="card leaderboard"><h2>🏆 {t.top}</h2>
          <div className="row">{[['all', lang === 'bn' ? 'সর্বকাল' : 'All time'], ['week', lang === 'bn' ? 'সাপ্তাহিক' : 'Weekly'], ['month', lang === 'bn' ? 'মাসিক' : 'Monthly']].map(([k, label]) => <button key={k} className={rankTab === k ? 'on' : ''} onClick={() => setRankTab(k)}>{label}</button>)}</div>
          <p className="muted"><small>{lang === 'bn' ? 'সাপ্তাহিক/মাসিক র‍্যাংক quality দিয়ে: পাওয়া like ×৫ + পাওয়া comment ×৩ + পোস্ট ×২ (সর্বোচ্চ ২০ পোস্ট)। Spam/fake engagement-এ পয়েন্ট কাটা যাবে।' : 'Weekly/monthly rank uses quality: likes received ×5 + comments received ×3 + posts ×2 (max 20 posts). Spam/fake engagement loses points.'}</small></p>
          {ranked.length === 0 && <p className="empty">{t.emptyChat}</p>}
          {ranked.length > 0 && <div className="podium">
            {[1, 0, 2].map((idx) => ranked[idx] && (
              <button key={ranked[idx].id} className={'podiumSpot p' + (idx + 1)} onClick={() => setProfileView(ranked[idx])}>
                <span className="podiumMedal">{medals[idx]}</span>
                <span className="podiumAvatar">{ranked[idx].avatar_url ? <img src={ranked[idx].avatar_url} alt="" /> : ranked[idx].avatar}</span>
                <strong>{ranked[idx].secret_name}</strong>
                <small>{ranked[idx].score || 0} {t.points}</small>
                <span className="podiumBase">{idx + 1}</span>
              </button>))}
          </div>}
          {ranked.map((p, i) => (
            <div key={p.id} className={p.id === me.id ? 'rankRow meRow' : 'rankRow'}>
              <span className="rankNum">{medals[i] || i + 1}</span>
              <button className="linkBtn rankName" onClick={() => setProfileView(p)}>
                <span className="rankAvatar">{p.avatar_url ? <img src={p.avatar_url} alt="" /> : p.avatar}</span>
                <span className="rankInfo"><strong>{p.secret_name}</strong>{p.is_ai && <em className="badge ai">{t.ai}</em>}
                  <span className="rankBar"><i style={{ width: Math.max(4, ((p.points || 0) / maxPts) * 100) + '%' }} /></span>
                </span>
              </button>
              <span className="rankPts">{p.score || 0}<small>{t.points}</small></span>
            </div>))}
        </section>
      })()}

      {tab === 'chat' && <section className="card"><h2>💬 {t.chat}</h2>
        {profiles.filter((p) => p.id !== me.id && !p.is_ai && !blocks.includes(p.id)).length === 0 && <p className="empty">{t.emptyChat}</p>}
        {profiles.filter((p) => p.id !== me.id && !p.is_ai && !blocks.includes(p.id)).map((p) => {
          const unread = messages.filter((m) => m.from === p.id && m.to === me.id && !m.read_at).length
          const last = [...messages].filter((m) => (m.from === p.id && m.to === me.id) || (m.from === me.id && m.to === p.id)).sort((a, b) => new Date(b.created_at) - new Date(a.created_at))[0]
          return <button className={chatWith?.id === p.id ? 'chatRow rich on' : 'chatRow rich'} key={p.id} onClick={() => openChat(p)}>
            <span className="avatarWrap"><span className="avatar">{p.avatarPhoto ? <img src={p.avatarPhoto} alt="" /> : p.avatar}</span>{p.last_seen_at && Date.now() - +new Date(p.last_seen_at) < 300000 && <i className="onlineDot" />}</span>
            <span className="chatMeta"><b>{p.secret_name}</b><small>{last ? last.body.slice(0, 42) : (p.bio || (lang === 'bn' ? 'কথা শুরু করুন…' : 'Say hello…'))}</small></span>
            <span className="chatSide">{p.last_seen_at && Date.now() - +new Date(p.last_seen_at) >= 300000 ? <small>{lang === 'bn' ? 'শেষ দেখা ' : 'seen '}{timeAgo(p.last_seen_at, lang)}</small> : last?.created_at && <small>{timeAgo(last.created_at, lang)}</small>}{unread > 0 && <i className="unreadBadge">{unread}</i>}</span>
          </button>
        })}
        {chatWith && <><h3>{chatWith.secret_name}</h3>
          <div className="chatBox">
            {messages.filter((m) => (m.from === me.id && m.to === chatWith.id) || (m.from === chatWith.id && m.to === me.id))
              .map((m) => <p key={m.id} className={m.from === me.id ? 'msg mine' : 'msg'}>{m.body}</p>)}
          </div>
          <div className="row"><input value={chatDraft} maxLength={2000} onChange={(e) => setChatDraft(e.target.value)} placeholder={t.messagePh}
            onKeyDown={(e) => e.key === 'Enter' && sendMessage()} />
            <button className="primary" onClick={sendMessage}>{t.send}</button></div></>}
      </section>}

      {tab === 'me' && (() => {
        const myPosts = posts.filter((x) => x.author_id === me.id)
        const myLikes = myPosts.reduce((n, x) => n + (x.likes || 0), 0)
        const myRank = [...profiles].sort((a, b) => (b.points || 0) - (a.points || 0)).findIndex((x) => x.id === me.id) + 1
        const pts = me.points || 0
        const nextLevel = LEVELS.find(([min]) => pts < min)
        const prevMin = [...LEVELS].reverse().find(([min]) => pts >= min)?.[0] || 0
        const levelPct = nextLevel ? Math.min(100, ((pts - prevMin) / (nextLevel[0] - prevMin)) * 100) : 100
        const joined = me.created_at ? new Date(me.created_at).toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : ''
        const shareReferral = async () => {
          const text = (lang === 'bn' ? 'Faceless-এ আসো — নাম গোপন, কথা সত্য। আমার রেফারাল কোড: ' : 'Join Faceless — no name, just truth. My referral code: ') + (me.referral_code || '')
          try { if (navigator.share) await navigator.share({ title: 'Faceless', text, url: location.origin }); else { await navigator.clipboard.writeText(text + ' ' + location.origin); showToast(t.copied) } } catch { /* ignore */ }
        }
        return <section className="mePage">
          <div className="profileHero">
            <div className="bigAvatar">{me.avatarPhoto ? <img src={me.avatarPhoto} alt="" /> : me.avatar}</div>
            <h2>{me.secret_name} {me.verified_human && <em className="badge ok">✓ {t.verified}</em>}</h2>
            {me.username && <p className="muted">@{me.username}{joined && <> · {lang === 'bn' ? 'যোগ দিয়েছেন' : 'Joined'} {joined}</>}</p>}
            {me.bio && <p className="bioText">{me.bio}</p>}
            <div className="statGrid">
              <div><strong>{myPosts.length}</strong><small>{t.posts}</small></div>
              <div><strong>{followerCount(me.id)}</strong><small>{t.followers}</small></div>
              <div><strong>{followingCount(me.id)}</strong><small>{t.following}</small></div>
              <div><strong>{myLikes}</strong><small>{lang === 'bn' ? 'লাইক পেয়েছেন' : 'Likes received'}</small></div>
            </div>
            <div className="levelBox">
              <div className="row spread"><span>⭐ {levelOf(pts)}</span><span>{pts} {t.points}{myRank > 0 && <> · 🏆 #{myRank}</>}</span></div>
              <div className="rankBar big"><i style={{ width: levelPct + '%' }} /></div>
              <small className="muted">{nextLevel ? (lang === 'bn' ? `পরের লেভেলে যেতে আর ${nextLevel[0] - pts} পয়েন্ট` : `${nextLevel[0] - pts} points to next level`) : (lang === 'bn' ? 'সর্বোচ্চ লেভেল!' : 'Highest level!')}</small>
            </div>
          </div>

          <div className="card meCard">
            <h3>🎁 {t.referral}</h3>
            <p className="muted"><small>{lang === 'bn' ? 'বন্ধু আপনার কোডে যোগ দিলে দুজনেই +৫০ পয়েন্ট পাবেন।' : 'When a friend joins with your code, you both get +50 points.'}</small></p>
            <div className="referralRow"><code>{me.referral_code || '—'}</code>
              <button onClick={async () => { try { await navigator.clipboard.writeText(me.referral_code || ''); showToast(t.copied) } catch { /* ignore */ } }}>{t.copy}</button>
              <button className="primary" onClick={shareReferral}>{lang === 'bn' ? 'শেয়ার করুন' : 'Share'}</button></div>
          </div>

          <div className="card meCard">
            <h3>✏️ {lang === 'bn' ? 'প্রোফাইল সাজান' : 'Edit profile'}</h3>
            <label><small>{t.secretName}</small><input value={editName} maxLength={40} onChange={(e) => setEditName(e.target.value)} /></label>
            <label><small>{t.bio}</small><input value={editBio} maxLength={160} onChange={(e) => setEditBio(e.target.value)} /></label>
            <button className="primary" onClick={async () => { if (editName.trim() && await updateProfile({ secret_name: editName.trim(), bio: editBio.trim() })) showToast(t.profileSaved) }}>{t.save}</button>
            <h4>Avatar</h4>
            <div className="row wrap">{AVATARS.map((a) => <button key={a} className={me.avatar === a && !me.avatarPhoto ? 'on avatarBtn' : 'avatarBtn'} onClick={() => updateProfile({ avatar: a, avatarPhoto: null })}>{a}</button>)}
              <label className="upload">📷<input type="file" accept="image/*" hidden onChange={(e) => uploadAvatar(e.target.files[0])} /></label></div>
          </div>

          <div className="card meCard">
            <h3>🎨 {lang === 'bn' ? 'দেখতে কেমন হবে' : 'Appearance'}</h3>
            <h4>{t.theme}</h4>
            <div className="themes">{[['primary', 'Primary'], ['premium', 'Premium Dark'], ['white', 'Pure White'], ['black', 'Pure Black']].map(([k, label]) => <button key={k} className={theme === k ? 'on' : ''} onClick={() => setTheme(k)}>{label}</button>)}</div>
            <h4>{lang === 'bn' ? 'ভাষা' : 'Language'}</h4>
            <div className="langRow"><button onClick={() => setLang('bn')} className={lang === 'bn' ? 'on' : ''}>বাংলা</button><button onClick={() => setLang('en')} className={lang === 'en' ? 'on' : ''}>English</button></div>
          </div>

          <div className="card meCard">
            <h3>📝 {t.myPosts} ({myPosts.length})</h3>
            {myPosts.length === 0 && <p className="empty">{t.emptyFeed}</p>}
            {myPosts.map((x) => <div key={x.id} className="miniPost"><p>{x.body}</p><small className="muted">❤️ {x.likes || 0} · {timeAgo(x.created_at, lang)}</small> <button onClick={() => deletePost(x)}>🗑</button></div>)}
          </div>

          <div className="card meCard">
            <h3>🔖 {t.bookmark} ({posts.filter((x) => bookmarks.includes(x.id)).length})</h3>
            {posts.filter((x) => bookmarks.includes(x.id)).length === 0 && <p className="empty">{t.emptyBookmarks}</p>}
            {posts.filter((x) => bookmarks.includes(x.id)).map((x) => <div key={x.id} className="miniPost"><p>{x.body}</p><button onClick={() => toggleBookmark(x)}>✕</button></div>)}
          </div>

          <div className="card meCard">
            <h3>🔒 {lang === 'bn' ? 'গোপনীয়তা ও নিরাপত্তা' : 'Privacy & safety'}</h3>
            <p><small className="muted">{lang === 'bn' ? 'সত্যি কথা: Faceless pseudonymous — আসল নাম, ফোন বা ইমেইল আমরা রাখি না, কিন্তু ছদ্মনামের পেছনের অ্যাকাউন্টটা সার্ভারে থাকে, তাই এটি সম্পূর্ণ anonymous নয়। নিজে যা পোস্টে লিখবেন, তা থেকে কেউ চিনে ফেলতে পারে — সাবধানে লিখুন। Block করলে ওই ব্যবহারকারী আপনাকে message/follow করতে পারবে না (database level-এ বন্ধ)। ৩ জন আলাদা ব্যবহারকারী report করলে পোস্ট নিজে থেকে লুকিয়ে যায়।' : 'Honest note: Faceless is pseudonymous — we never store your real name, phone or email, but an account exists behind your secret name, so it is not fully anonymous. What you write can identify you, so post carefully. Blocking stops that user messaging/following you at database level. A post reported by 3 different users is auto-hidden.'}</small></p>
            <h4>⭐ {t.points}</h4><p><small className="muted">{lang === 'bn' ? 'পোস্ট +১০, comment +৫, like দিলে +১, referral সফল হলে দুজনেই +৫০ (একবারই, নিজের কোড নিজে ব্যবহার করা যাবে না)। মানসম্মত পোস্টে like/comment পেলে সাপ্তাহিক র‍্যাংক বাড়ে।' : 'Post +10, comment +5, giving a like +1, successful referral +50 each (once only, never your own code). Quality posts that earn likes/comments raise your weekly rank.'}</small></p>
            <label className="check"><input type="checkbox" checked={!!me.hide_leaderboard} onChange={async (e) => { await updateProfile({ hide_leaderboard: e.target.checked }); setMe((m) => ({ ...m, hide_leaderboard: e.target.checked })) }} /> {lang === 'bn' ? 'Leaderboard-এ আমাকে দেখাবেন না (গোপনীয়তা)' : 'Hide me from leaderboard (privacy)'}</label>
            {me.is_admin && <><h4>🛡️ Moderation</h4>
            <button onClick={async () => { const { data } = await supabase.from('reports').select('*').order('created_at', { ascending: false }).limit(50); setAdminReports(data || []) }}>{lang === 'bn' ? 'Report গুলো দেখুন' : 'View reports'}</button>
            {adminReports && (adminReports.length === 0 ? <p className="muted"><small>{lang === 'bn' ? 'কোনো report নেই।' : 'No reports.'}</small></p> : adminReports.map((r) => <div key={r.id} className="miniPost"><small>{r.reason} · {r.status} · {timeAgo(r.created_at, lang)}</small><div className="row">
              {r.post_id && <button onClick={async () => { await supabase.from('posts').update({ hidden: true }).eq('id', r.post_id); await supabase.from('reports').update({ status: 'actioned' }).eq('id', r.id); loadAll(me.id, true) }}>{lang === 'bn' ? 'পোস্ট লুকান' : 'Hide post'}</button>}
              {r.post_id && <button onClick={async () => { await supabase.from('posts').update({ hidden: false }).eq('id', r.post_id); await supabase.from('reports').update({ status: 'dismissed' }).eq('id', r.id); loadAll(me.id, true) }}>{lang === 'bn' ? 'ফিরিয়ে দিন' : 'Restore'}</button>}
            </div></div>))}</>}
            <h4>{t.nid}</h4><p><small className="muted">{t.nidNote}</small></p>
            <button onClick={() => showToast(lang === 'bn' ? 'যাচাই ফ্লো শীঘ্রই আসছে — NID ডেটা সংরক্ষণ করা হয় না।' : 'Verification flow coming soon — NID data is never stored.')}>{t.nid}</button>
            {blocks.length > 0 && <><h4>⛔ {t.blocked} ({blocks.length})</h4>
              {blocks.map((id) => <p key={id}>{profileOf(id).secret_name} <button onClick={() => toggleBlock(id)}>{t.unblock}</button></p>)}</>}
          </div>

          {!isInApp && <div className="card meCard center">
            <h3>📱 Faceless App</h3>
            <p className="muted"><small>{lang === 'bn' ? 'ফোনে app install করে আরও সহজে চালান। একই username + password দিয়ে login হবে।' : 'Install the app for a smoother phone experience. Log in with the same username + password.'}</small></p>
            <a className="appDownload" href="https://github.com/zovayed-bot/faceless/releases/download/v1.0/Faceless.apk">⬇ {lang === 'bn' ? 'App ডাউনলোড করুন (APK)' : 'Download App (APK)'}</a>
          </div>}
          <button className="logoutBtn" onClick={logout}>{t.logout}</button>
        </section>
      })()}

      <nav>{[['feed', '🏠', t.feed], ['community', '👥', lang === 'bn' ? 'কমিউনিটি' : 'Community'], ['top', '🏆', t.top], ['chat', '💬', t.chat], ['me', '👤', t.me]].map(([k, icon, label]) => (
        <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>
          <span className="navIcon">{icon}{k === 'chat' && unreadMsgs > 0 && <i className="unreadBadge">{unreadMsgs}</i>}</span><small>{label}</small>
        </button>))}</nav>
      {overlays}
    </div>
  )
}
