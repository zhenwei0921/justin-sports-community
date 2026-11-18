import { useEffect, useRef, useState } from 'react';
import { FileText, Mic, Paperclip, Square } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { CHAT_ATTACHMENT_MAX_BYTES, chatAttachmentKind, type ChatAttachmentKind } from '@/lib/inbox';

export type UploadedChatFile = { path: string; kind: ChatAttachmentKind; name: string };
const ACCEPT = 'image/*,video/*,audio/*,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.zip';

/** Uploads one chat file into the sender's private folder (e.g. `<uid>/club-chats/<club>`). */
export async function uploadChatFile(file: File, folder: string): Promise<UploadedChatFile> {
  const ext = (file.name.split('.').pop() || 'bin').replace(/[^A-Za-z0-9]/g, '').slice(0, 10) || 'bin';
  const path = `${folder}/${crypto.randomUUID()}.${ext}`;
  const up = await supabase.storage.from('member-media').upload(path, file, { contentType: file.type || 'application/octet-stream', upsert: false });
  if (up.error) throw new Error('The attachment could not be uploaded.');
  return { path, kind: chatAttachmentKind(file.type), name: file.name.slice(0, 160) };
}
export function removeChatFile(path: string) { void supabase.storage.from('member-media').remove([path]); }

export function ChatAttachment({ url, kind, name }: { url: string; kind: string; name: string }) {
  if (kind === 'image') return <a href={url} target="_blank" rel="noreferrer"><img src={url} alt={name} loading="lazy" className="mb-2 max-h-72 w-full rounded object-cover" /></a>;
  if (kind === 'video') return <video src={url} controls preload="metadata" playsInline className="mb-2 max-h-72 w-full rounded" />;
  if (kind === 'audio') return <audio src={url} controls preload="metadata" className="mb-2 block w-64 max-w-full" />;
  return <a href={url} target="_blank" rel="noreferrer" download={name} className="mb-2 flex items-center gap-2 underline break-all"><FileText size={16} />{name}</a>;
}

/** Paperclip + microphone buttons shared by chat composers. */
export function ChatAttachControls({ zh, disabled, onFile, onError, onRecording }: { zh: boolean; disabled: boolean; onFile: (file: File) => void; onError: (message: string) => void; onRecording: (recording: boolean) => void }) {
  const t = (en: string, ch: string) => zh ? ch : en;
  const input = useRef<HTMLInputElement>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const [recording, setRecording] = useState(false);
  useEffect(() => () => { if (recorder.current?.state === 'recording') recorder.current.stop(); }, []);
  const mark = (value: boolean) => { setRecording(value); onRecording(value); };
  function accept(file: File) { if (file.size > CHAT_ATTACHMENT_MAX_BYTES) onError(t('Attachments can be up to 25 MB.', '附件最大 25 MB。')); else onFile(file); }
  async function toggle() {
    if (recording) { recorder.current?.stop(); return; }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const type = ['audio/webm', 'audio/mp4', 'audio/ogg'].find(v => MediaRecorder.isTypeSupported(v)) ?? '';
      const rec = new MediaRecorder(stream, type ? { mimeType: type } : undefined);
      const chunks: Blob[] = [];
      rec.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
      rec.onstop = () => {
        stream.getTracks().forEach(track => track.stop()); mark(false);
        const mime = (rec.mimeType || type || 'audio/webm').split(';')[0] ?? 'audio/webm';
        const ext = mime.includes('mp4') ? 'm4a' : mime.includes('ogg') ? 'ogg' : 'webm';
        const blob = new Blob(chunks, { type: mime });
        if (blob.size) accept(new File([blob], `voice-message-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}.${ext}`, { type: mime }));
      };
      recorder.current = rec; rec.start(); mark(true);
    } catch { onError(t('Microphone access was blocked. Allow it in your browser to record.', '无法使用麦克风，请在浏览器中允许后再录音。')); }
  }
  return <>
    <input ref={input} type="file" className="hidden" aria-label={t('Attachment file', '附件文件')} accept={ACCEPT} onChange={e => { const f = e.target.files?.[0]; e.target.value = ''; if (f) accept(f); }} />
    <Button type="button" variant="outline" size="icon" aria-label={t('Add photo, video, audio or file', '添加照片、视频、音频或文件')} disabled={disabled || recording} onClick={() => input.current?.click()}><Paperclip size={18} /></Button>
    <Button type="button" variant={recording ? 'sport' : 'outline'} size="icon" aria-label={recording ? t('Stop recording', '停止录音') : t('Record voice message', '录制语音消息')} disabled={disabled} onClick={() => void toggle()}>{recording ? <Square size={18} /> : <Mic size={18} />}</Button>
  </>;
}
