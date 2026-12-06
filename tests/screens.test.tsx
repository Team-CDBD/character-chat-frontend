import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { LoginScreen, CharacterListScreen } from "../components/screens";
import type { Character } from "../lib/store";

const character: Character = {
  id: "c1", name: "강현우", intro: "소꿉친구", personality: "다정함", speech: "반말", relation: "친구",
  background: "같은 동네", extra: "", firstScene: "비 오는 날", personaName: "예진", personaAge: "20대",
  personaJob: "개발자", personaRelation: "친구", personaExtra: "",
};

describe("화면 컴포넌트", () => {
  it("로그인 버튼을 누르면 onLogin을 호출한다", () => {
    const onLogin = vi.fn();
    render(<LoginScreen email="a@b.com" setEmail={vi.fn()} password="" setPassword={vi.fn()} onLogin={onLogin} onGoSignup={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "로그인" }));
    expect(onLogin).toHaveBeenCalledTimes(1);
  });

  it("캐릭터 이름과 소개를 표시하고 클릭하면 onOpen을 호출한다", () => {
    const onOpen = vi.fn();
    render(<CharacterListScreen character={character} onOpen={onOpen} onCreate={vi.fn()} onManage={vi.fn()} />);
    expect(screen.getByText("강현우")).toBeInTheDocument();
    expect(screen.getByText("소꿉친구")).toBeInTheDocument();
    fireEvent.click(screen.getByText("강현우"));
    expect(onOpen).toHaveBeenCalledTimes(1);
  });

  it("캐릭터가 없으면 빈 상태를 표시한다", () => {
    render(<CharacterListScreen character={null} onOpen={vi.fn()} onCreate={vi.fn()} onManage={vi.fn()} />);
    expect(screen.getByText("아직 캐릭터가 없어요")).toBeInTheDocument();
  });
});
