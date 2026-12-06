import type { Character, Persona } from "./types";

export const DEFAULT_PERSONA: Persona = {
  name: "예진",
  age: "20대",
  job: "백엔드 개발자",
  relation: "현우와 중학교 때부터 친구",
  extra: "최근 면접을 준비하고 있다.",
};

export function emptyCharacter(id = ""): Character {
  return {
    id,
    name: "",
    intro: "",
    personality: "",
    speech: "",
    relation: "",
    background: "",
    extra: "",
    firstScene: "",
    personaName: "예진",
    personaAge: "20대",
    personaJob: "",
    personaRelation: "",
    personaExtra: "",
  };
}
