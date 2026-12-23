// 自分のアイコンを決める（設定画面の中で使う。仕様: docs/user-settings.md の「アイコン」）
// 絵文字と背景の色を選ぶか、写真を選ぶ。写真は、この画面の中で正方形に切り抜いて小さくしてから送る
import { useEffect, useRef, useState } from 'react'
import {
  avatarUrl,
  fetchAvatarSettings,
  getAvatarVersion,
  refreshAvatars,
  resetAvatar,
  saveAvatarEmoji,
  uploadAvatarImage,
} from '../../api/avatarApi.js'
import { SkeletonAvatar } from '../../components/Loading.jsx'
import { AVATAR_COLORS, AVATAR_EMOJIS, AVATAR_IMAGE_MAX_BYTES, AVATAR_IMAGE_SIZE } from './avatarOptions.js'
import './avatar.css'

// 選んだ写真を、真ん中で正方形に切り抜き、AVATAR_IMAGE_SIZE の JPEG にする
async function toSquareJpeg(file) {
  const bitmap = await createImageBitmap(file)
  const side = Math.min(bitmap.width, bitmap.height)
  const canvas = document.createElement('canvas')
  canvas.width = AVATAR_IMAGE_SIZE
  canvas.height = AVATAR_IMAGE_SIZE
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#fff' // 透明な部分（PNG）は白にする
  ctx.fillRect(0, 0, AVATAR_IMAGE_SIZE, AVATAR_IMAGE_SIZE)
  ctx.drawImage(
    bitmap,
    (bitmap.width - side) / 2,
    (bitmap.height - side) / 2,
    side,
    side,
    0,
    0,
    AVATAR_IMAGE_SIZE,
    AVATAR_IMAGE_SIZE,
  )
  bitmap.close()
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error())), 'image/jpeg', 0.85),
  )
}

// user：{ userCode, displayName }（設定画面で取ったもの）。onSaved：保存できたとき、onCancel：やめたとき
export default function AvatarEditor({ user, onSaved, onCancel }) {
  const [current, setCurrent] = useState(null) // 今の設定 { type, emoji, color }。null は読み込み中
  const [loadError, setLoadError] = useState('')
  // 選んでいるもの。mode は 'initial'（頭文字）・'emoji'・'image'
  const [mode, setMode] = useState('initial')
  const [emoji, setEmoji] = useState(AVATAR_EMOJIS[0])
  const [color, setColor] = useState(AVATAR_COLORS[0].value)
  const [photo, setPhoto] = useState(null) // 新しく選んだ写真 { blob, url }
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const fileRef = useRef(null)

  useEffect(() => {
    fetchAvatarSettings()
      .then((data) => {
        setCurrent(data)
        if (data.type === 'EMOJI') {
          setMode('emoji')
          setEmoji(data.emoji)
          setColor(data.color)
        } else if (data.type === 'IMAGE') {
          setMode('image')
        }
      })
      .catch((e) => setLoadError(e.message))
  }, [])

  // 選んだ写真の URL は、使い終わったら片付ける
  useEffect(() => () => photo && URL.revokeObjectURL(photo.url), [photo])

  function chooseEmoji(value) {
    setEmoji(value)
    setMode('emoji')
  }

  function chooseColor(value) {
    setColor(value)
    setMode('emoji')
  }

  async function choosePhoto(e) {
    const file = e.target.files?.[0]
    e.target.value = '' // 同じ写真をもう一度選んでも動くように
    if (!file) return
    setError('')
    try {
      const blob = await toSquareJpeg(file)
      if (blob.size > AVATAR_IMAGE_MAX_BYTES) {
        setError('写真が大きすぎます。別の写真を選んでください')
        return
      }
      setPhoto({ blob, url: URL.createObjectURL(blob) })
      setMode('image')
    } catch {
      setError('この写真は読み込めませんでした。別の写真を選んでください')
    }
  }

  async function handleSave() {
    if (saving) return
    setSaving(true)
    setError('')
    try {
      if (mode === 'emoji') {
        await saveAvatarEmoji(emoji, color)
      } else if (mode === 'image') {
        // 前から写真で、新しく選んでいなければ、そのまま
        if (photo) await uploadAvatarImage(photo.blob)
      } else {
        await resetAvatar()
      }
      refreshAvatars() // どの画面のアイコンも新しくする
      onSaved()
    } catch (err) {
      setError(err.message)
      setSaving(false)
    }
  }

  // プレビュー（大きく出す）
  let preview
  if (mode === 'emoji') {
    preview = (
      <span className="avatar-preview" style={{ background: color }}>
        <span className="avatar-preview__emoji">{emoji}</span>
      </span>
    )
  } else if (mode === 'image') {
    const src = photo ? photo.url : avatarUrl(user.userCode, getAvatarVersion())
    preview = <img className="avatar-preview" src={src} alt="" />
  } else {
    preview = <span className="avatar-preview avatar-preview--initial">{[...user.displayName][0]}</span>
  }

  return (
    <div className="avatar-editor">
      <div className="avatar-editor__preview" aria-label="アイコンのプレビュー" role="img">
        {current === null && !loadError ? <SkeletonAvatar large /> : preview}
      </div>
      {loadError && <p className="user-error" role="alert">{loadError}</p>}

      <h3 className="avatar-editor__title">絵文字</h3>
      <div className="avatar-emojis">
        {AVATAR_EMOJIS.map((value) => (
          <button
            key={value}
            type="button"
            className="avatar-choice"
            aria-label={`絵文字 ${value}`}
            aria-pressed={mode === 'emoji' && emoji === value}
            onClick={() => chooseEmoji(value)}
          >
            {value}
          </button>
        ))}
      </div>

      <h3 className="avatar-editor__title">背景の色</h3>
      <div className="avatar-colors">
        {AVATAR_COLORS.map(({ value, name }) => (
          <button
            key={value}
            type="button"
            className="avatar-color"
            style={{ background: value }}
            aria-label={`色 ${name}`}
            aria-pressed={mode === 'emoji' && color === value}
            onClick={() => chooseColor(value)}
          />
        ))}
      </div>

      <h3 className="avatar-editor__title">写真</h3>
      <input
        ref={fileRef}
        className="avatar-editor__file"
        type="file"
        accept="image/*"
        aria-label="写真のファイル"
        onChange={choosePhoto}
      />
      <div className="button-stack">
        <button className="button button-outline" type="button" onClick={() => fileRef.current?.click()}>
          写真を選ぶ
        </button>
        {mode !== 'initial' && (
          <button className="button button-outline" type="button" onClick={() => setMode('initial')}>
            頭文字に戻す
          </button>
        )}
      </div>

      {error && <p className="user-error" role="alert">{error}</p>}
      <div className="button-row">
        <button className="button button-outline" type="button" onClick={onCancel} disabled={saving}>
          キャンセル
        </button>
        <button className="button" type="button" onClick={handleSave} disabled={saving || current === null}>
          {saving ? '保存中…' : '保存する'}
        </button>
      </div>
    </div>
  )
}
