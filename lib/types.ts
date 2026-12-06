export type MessageStatus = "streaming" | "done" | "error" | "stopped";

export type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  /** 없으면 "done"으로 취급합니다. assistant 메시지의 생성 상태입니다. */
  status?: MessageStatus;
  /** status === "error"일 때 사용자에게 보여줄 문구 */
  error?: string;
};

export type Character = {
  id: string;
  name: string;
  intro: string;
  personality: string;
  speech: string;
  relation: string;
  background: string;
  extra: string;
  image?: string;
  firstScene: string;
  personaName: string;
  personaAge: string;
  personaJob: string;
  personaRelation: string;
  personaExtra: string;
};

export type Persona = {
  name: string;
  age: string;
  job: string;
  relation: string;
  extra: string;
};
