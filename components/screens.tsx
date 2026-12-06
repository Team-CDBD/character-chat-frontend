'use client';

import { useMemo, useRef, useState, type KeyboardEvent } from "react";
import { useVirtualizer } from "@tanstack/react-virtual";
import ReactMarkdown from "react-markdown";
import { ArrowDown, ArrowUp, ImagePlus, Square } from "lucide-react";
import type { Character, ChatMessage, Persona } from "@/lib/types";
import { useStickToBottom } from "@/lib/hooks/useStickToBottom";
import { Button, Center, Field, Header } from "./ui";

type Updater<T> = (updater: (old: T) => T) => void;

/* ───────── 로그인 / 회원가입 ───────── */

export function LoginScreen({
  email, setEmail, password, setPassword, onLogin, onGoSignup,
}: {
  email: string; setEmail: (value: string) => void;
  password: string; setPassword: (value: string) => void;
  onLogin: () => void; onGoSignup: () => void;
}) {
  return (
    <>
      <div className="login-brand"><h1>나의 캐릭터</h1><p>나만의 캐릭터와 이어지는 이야기</p></div>
      <div className="form-area">
        <Field label="이메일" value={email} onChange={setEmail} placeholder="example@email.com" />
        <Field label="비밀번호" value={password} onChange={setPassword} placeholder="비밀번호 입력" />
        <Button onClick={onLogin}>로그인</Button>
        <Button secondary onClick={onGoSignup}>회원가입</Button>
      </div>
      <small className="privacy">모든 캐릭터는 비공개로 보관됩니다.</small>
    </>
  );
}

export function SignupScreen({
  email, setEmail, password, setPassword, confirm, setConfirm, onSubmit, onBack, onGoLogin,
}: {
  email: string; setEmail: (value: string) => void;
  password: string; setPassword: (value: string) => void;
  confirm: string; setConfirm: (value: string) => void;
  onSubmit: () => void; onBack: () => void; onGoLogin: () => void;
}) {
  return (
    <>
      <Header title="회원가입" back={onBack} />
      <div className="page-content">
        <h2>캐릭터와의 이야기를 시작해요</h2>
        <Field label="이메일" value={email} onChange={setEmail} />
        <Field label="비밀번호" value={password} onChange={setPassword} placeholder="8자 이상 입력" />
        <Field label="비밀번호 확인" value={confirm} onChange={setConfirm} placeholder="비밀번호를 다시 입력" />
      </div>
      <div className="bottom">
        <Button onClick={onSubmit}>가입 완료</Button>
        <button className="text-button" onClick={onGoLogin}>이미 계정이 있나요? 로그인</button>
      </div>
    </>
  );
}

/* ───────── 캐릭터 ───────── */

export function CharacterListScreen({
  character, onOpen, onCreate, onManage,
}: {
  character: Character | null;
  onOpen: () => void; onCreate: () => void; onManage: () => void;
}) {
  return (
    <>
      <Header title="내 캐릭터" />
      <div className="page-content">
        <h3 className="section-title">다시 이야기할 이야기</h3>
        {character ? (
          <button className="character-row" onClick={onOpen}>
            <div className="avatar">{character.name.slice(0, 1)}</div>
            <div className="row-info"><b>{character.name}</b><small>{character.intro}</small></div>
            <small>어제</small>
          </button>
        ) : (
          <div className="empty-inline"><b>아직 캐릭터가 없어요</b><small>첫 캐릭터를 만들어 대화를 시작해 보세요.</small></div>
        )}
      </div>
      <div className="bottom">
        <Button onClick={onCreate}>새 캐릭터 만들기</Button>
        {character && <Button secondary onClick={onManage}>캐릭터 관리</Button>}
      </div>
    </>
  );
}

export function CharacterCreateScreen({
  form, patch, persona, setPersona, step, setStep, onSave, onBack,
}: {
  form: Character; patch: (key: keyof Character, value: string) => void;
  persona: Persona; setPersona: Updater<Persona>;
  step: number; setStep: (step: number) => void;
  onSave: () => void; onBack: () => void;
}) {
  return (
    <>
      <Header title="캐릭터 만들기" back={onBack} />
      <div className="page-content wizard">
        <div className="step-label">{step} / 4단계</div>
        {step === 1 && <>
          <h2>어떤 캐릭터인가요?</h2>
          <div className="image-upload"><ImagePlus /><small>이미지 등록</small></div>
          <Field label="캐릭터 이름" required value={form.name} onChange={(v) => patch("name", v)} placeholder="캐릭터 이름" />
          <Field label="캐릭터 소개" required value={form.intro} onChange={(v) => patch("intro", v)} area placeholder="캐릭터를 소개해 주세요" />
          <p className="hint">이미지는 선택 사항이에요.</p>
        </>}
        {step === 2 && <>
          <h2>캐릭터의 성격을 정해주세요</h2>
          <Field label="성격" required value={form.personality} onChange={(v) => patch("personality", v)} placeholder="무뚝뚝하지만 다정하다." />
          <Field label="말투" value={form.speech} onChange={(v) => patch("speech", v)} placeholder="짧은 반말을 쓴다." />
          <Field label="배경" value={form.background} onChange={(v) => patch("background", v)} placeholder="같은 동네에서 자랐다." />
          <Field label="사용자와의 관계" required value={form.relation} onChange={(v) => patch("relation", v)} placeholder="10년 된 소꿉친구" />
          <Field label="추가 설정" value={form.extra} onChange={(v) => patch("extra", v)} area placeholder="말보다 행동으로 표현한다." />
        </>}
        {step === 3 && <>
          <h2>캐릭터가 바라보는 나</h2><p className="sub">캐릭터마다 서로 다른 역할을 설정할 수 있어요.</p>
          <Field label="이름" required value={persona.name} onChange={(v) => setPersona((s) => ({ ...s, name: v }))} />
          <Field label="나이 / 연령대" value={persona.age} onChange={(v) => setPersona((s) => ({ ...s, age: v }))} />
          <Field label="직업" value={persona.job} onChange={(v) => setPersona((s) => ({ ...s, job: v }))} />
          <Field label="관계 설정" value={persona.relation} onChange={(v) => setPersona((s) => ({ ...s, relation: v }))} />
          <Field label="추가 설명" value={persona.extra} onChange={(v) => setPersona((s) => ({ ...s, extra: v }))} />
        </>}
        {step === 4 && <>
          <h2>처음 만나는 순간을 정해요</h2><p className="sub">첫 대화에서 한 번만 보여주는 장면이에요.</p>
          <Field label="첫 장면" required value={form.firstScene} onChange={(v) => patch("firstScene", v)} area placeholder="비가 내리는 저녁..." />
          <div className="preview"><small>미리보기</small><p>대화 시작 시 첫 장면이 먼저 표시됩니다.</p></div>
        </>}
      </div>
      <div className="bottom">
        <Button disabled={(step === 1 && !form.name.trim()) || (step === 4 && !form.firstScene.trim())} onClick={() => step < 4 ? setStep(step + 1) : onSave()}>
          {step === 4 ? "캐릭터 만들기" : "다음"}
        </Button>
      </div>
    </>
  );
}

export function CharacterDetailScreen({
  character, onBack, onChat, onSettings,
}: {
  character: Character; onBack: () => void; onChat: () => void; onSettings: () => void;
}) {
  return (
    <>
      <Header title="캐릭터 정보" back={onBack} />
      <div className="page-content">
        <div className="profile-avatar">{character.name.slice(0, 1)}</div>
        <h2>{character.name}</h2><p className="sub">{character.intro}</p>
        <div className="detail-line"><small>성격</small>{character.personality}</div>
        <div className="detail-line"><small>말투</small>{character.speech}</div>
        <div className="detail-line"><small>관계</small>{character.relation}</div>
        <div className="detail-line"><small>배경</small>{character.background}</div>
      </div>
      <div className="bottom">
        <Button onClick={onChat}>대화 이야기하기</Button>
        <Button secondary onClick={onSettings}>설정 및 관리</Button>
      </div>
    </>
  );
}

export function CharacterManageScreen({
  character, onBack, onEdit, onReset, onDelete,
}: {
  character: Character; onBack: () => void; onEdit: () => void; onReset: () => void; onDelete: () => void;
}) {
  return (
    <>
      <Header title="설정 및 관리" back={onBack} />
      <div className="page-content">
        <h2>{character.name}</h2><p className="sub">캐릭터의 설정과 대화를 관리해요.</p>
        <Button secondary onClick={onEdit}>캐릭터 설정 수정</Button>
        <Button secondary onClick={onReset}>대화 초기화</Button>
        <Button secondary danger onClick={onDelete}>캐릭터 삭제</Button>
        <div className="preview"><small>대화 초기화</small><p>대화 기록과 기억, 관계 상태가 삭제됩니다. 캐릭터 설정은 유지돼요.</p></div>
        <div className="preview"><small>캐릭터 삭제</small><p>캐릭터와 모든 대화·기억이 함께 삭제돼요.</p></div>
      </div>
    </>
  );
}

export function CharacterEditScreen({
  form, patch, onSave, onBack,
}: {
  form: Character; patch: (key: keyof Character, value: string) => void;
  onSave: () => void; onBack: () => void;
}) {
  return (
    <>
      <Header title="캐릭터 설정 수정" back={onBack} />
      <div className="page-content">
        <p className="sub">수정 내용은 다음 메시지부터 반영됩니다.</p>
        <Field label="이름" value={form.name} onChange={(v) => patch("name", v)} />
        <Field label="소개" value={form.intro} onChange={(v) => patch("intro", v)} />
        <Field label="성격" value={form.personality} onChange={(v) => patch("personality", v)} />
        <Field label="말투" value={form.speech} onChange={(v) => patch("speech", v)} />
        <Field label="사용자와의 관계" value={form.relation} onChange={(v) => patch("relation", v)} />
        <p className="hint">이미지·배경·추가 설정·나의 역할도 이 화면에서 수정할 수 있어요.</p>
      </div>
      <div className="bottom"><Button onClick={onSave}>변경사항 저장</Button></div>
    </>
  );
}

export function SuccessScreen({ onDone }: { onDone: () => void }) {
  return (
    <>
      <Header title="수정 완료" />
      <Center title="설정이 저장됐어요." desc="다음 메시지부터 새 설정을 사용합니다." button="캐릭터 정보 보기" onClick={onDone} />
    </>
  );
}

/* ───────── 채팅 ───────── */

type Row = { kind: "scene"; id: string } | { kind: "message"; id: string; message: ChatMessage };

function estimateRowSize(row: Row | undefined): number {
  if (!row) return 76;
  if (row.kind === "scene") return 120;
  return Math.max(76, Math.ceil(row.message.content.length / 42) * 22 + 40);
}

function MessageBubble({
  message, character, isLast, canRetry, onRetry,
}: {
  message: ChatMessage; character: Character | null; isLast: boolean; canRetry: boolean; onRetry: () => void;
}) {
  const waiting = message.status === "streaming" && !message.content;
  const showRetry = isLast && canRetry && (message.status === "error" || message.status === "stopped");
  return (
    <>
      {message.role === "assistant" && <div className="tiny-avatar">{character?.name.slice(0, 1)}</div>}
      <div className="bubble-wrap">
        <div className="bubble">
          {waiting ? (
            <div className="typing" role="status"><span /><span /><span /> 답변 생성 중…</div>
          ) : (
            message.content && <ReactMarkdown>{message.content}</ReactMarkdown>
          )}
          {message.status === "stopped" && <div className="bubble-note">응답을 중단했어요.</div>}
          {message.status === "error" && <div className="bubble-note error" role="alert">{message.error ?? "응답을 만들지 못했어요."}</div>}
        </div>
        {showRetry && <button className="retry-button" onClick={onRetry}>다시 시도</button>}
      </div>
    </>
  );
}

export function ChatScreen({
  character, messages, isStreaming, canRegenerate, onSend, onStop, onRegenerate, onBack, onInfo,
}: {
  character: Character | null;
  messages: ChatMessage[];
  isStreaming: boolean;
  canRegenerate: boolean;
  /** 전송했으면 true (입력창을 비웁니다) */
  onSend: (text: string) => boolean;
  onStop: () => void;
  onRegenerate: () => void;
  onBack: () => void;
  onInfo: () => void;
}) {
  const [draft, setDraft] = useState("");

  const rows = useMemo<Row[]>(
    () => [
      { kind: "scene", id: "scene" },
      ...messages.map((message): Row => ({ kind: "message", id: message.id, message })),
    ],
    [messages],
  );

  const last = messages[messages.length - 1];
  const { scrollRef, contentRef, isAtBottom, scrollToBottom, onScroll } = useStickToBottom<HTMLDivElement>(
    `${messages.length}:${last?.content.length ?? 0}:${last?.status ?? ""}`,
  );

  const virtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: (index) => estimateRowSize(rows[index]),
    getItemKey: (index) => rows[index]?.id ?? index,
    overscan: 8,
    initialRect: { width: 430, height: 700 },
  });

  const submit = () => {
    if (isStreaming || !draft.trim()) return;
    scrollToBottom(); // 내가 보낼 때는 항상 맨 아래로
    if (onSend(draft)) setDraft("");
  };

  const regenerate = () => {
    scrollToBottom();
    onRegenerate();
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    // 한글 등 IME 조합 중 Enter는 글자 확정용이라 전송하면 안 됩니다.
    if (event.nativeEvent.isComposing || event.keyCode === 229) return;
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      submit();
    } else if (event.key === "Escape" && isStreaming) {
      onStop();
    }
  };

  return (
    <>
      <Header title={character?.name || "대화"} back={onBack} />
      <div className="chat-body">
        <div className="chat-scroller" ref={scrollRef} onScroll={onScroll} data-testid="chat-scroller">
          <div ref={contentRef} style={{ height: virtualizer.getTotalSize(), position: "relative" }}>
            {virtualizer.getVirtualItems().map((item) => {
              const row = rows[item.index];
              if (!row) return null;
              const style = { position: "absolute" as const, top: 0, left: 0, width: "100%", transform: `translateY(${item.start}px)` };

              if (row.kind === "scene") {
                return (
                  <div key={row.id} ref={virtualizer.measureElement} data-index={item.index} style={style}>
                    <div className="scene-card"><small>첫 장면</small><p>{character?.firstScene}</p></div>
                  </div>
                );
              }
              return (
                <div key={row.id} ref={virtualizer.measureElement} data-index={item.index}
                  className={`virtual-message ${row.message.role}`} style={style}>
                  <MessageBubble message={row.message} character={character}
                    isLast={item.index === rows.length - 1} canRetry={canRegenerate} onRetry={regenerate} />
                </div>
              );
            })}
          </div>
        </div>
        {!isAtBottom && (
          <button className="jump-bottom" onClick={scrollToBottom} aria-label="맨 아래로 이동">
            <ArrowDown size={14} /> {isStreaming ? "새 답변" : "최신 메시지"}
          </button>
        )}
      </div>
      <div className="composer">
        <input value={draft} onChange={(event) => setDraft(event.target.value)} onKeyDown={onKeyDown}
          aria-label="메시지 입력"
          placeholder={isStreaming ? "답변 생성 중에는 전송할 수 없어요" : "여기에 메시지를 입력하세요"} />
        {isStreaming ? (
          <button type="button" onClick={onStop} aria-label="응답 중단"><Square size={15} fill="currentColor" /></button>
        ) : (
          <button type="button" onClick={submit} disabled={!draft.trim()} aria-label="전송"><ArrowUp size={20} /></button>
        )}
      </div>
      <div className="chat-tools">
        <button onClick={regenerate} disabled={!canRegenerate}>마지막 답변 다시 생성</button>
        <button className="chat-info" onClick={onInfo}>정보</button>
      </div>
    </>
  );
}
