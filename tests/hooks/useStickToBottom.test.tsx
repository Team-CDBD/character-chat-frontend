import { describe, expect, it } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { useStickToBottom } from "../../lib/hooks/useStickToBottom";

const CLIENT = 400;
const layout = { scrollHeight: 1000, scrollTop: 0 };

function Harness({ trigger }: { trigger: number }) {
  const { scrollRef, contentRef, isAtBottom, scrollToBottom, onScroll } = useStickToBottom<HTMLDivElement>(trigger);
  return (
    <div>
      <div ref={scrollRef} onScroll={onScroll} data-testid="scroller"><div ref={contentRef} /></div>
      <span data-testid="at-bottom">{String(isAtBottom)}</span>
      <button onClick={scrollToBottom}>맨 아래로</button>
    </div>
  );
}

/** jsdom은 레이아웃이 없어서 스크롤 관련 값을 직접 흉내 냅니다. */
function mockLayout(el: HTMLElement) {
  Object.defineProperty(el, "scrollHeight", { configurable: true, get: () => layout.scrollHeight });
  Object.defineProperty(el, "clientHeight", { configurable: true, get: () => CLIENT });
  Object.defineProperty(el, "scrollTop", { configurable: true, get: () => layout.scrollTop, set: (v: number) => { layout.scrollTop = v; } });
}

describe("useStickToBottom", () => {
  it("바닥에 있으면 내용이 늘어날 때마다 따라 내려간다", () => {
    layout.scrollHeight = 1000; layout.scrollTop = 0;
    const { rerender } = render(<Harness trigger={0} />);
    mockLayout(screen.getByTestId("scroller"));

    rerender(<Harness trigger={1} />);
    expect(layout.scrollTop).toBe(600);

    layout.scrollHeight = 1300; // 스트리밍으로 내용이 길어짐
    rerender(<Harness trigger={2} />);
    expect(layout.scrollTop).toBe(900);
    expect(screen.getByTestId("at-bottom")).toHaveTextContent("true");
  });

  it("사용자가 위로 올리면 따라가지 않고 '맨 아래로' 상태를 알려준다", () => {
    layout.scrollHeight = 1000; layout.scrollTop = 0;
    const { rerender } = render(<Harness trigger={0} />);
    const scroller = screen.getByTestId("scroller");
    mockLayout(scroller);
    rerender(<Harness trigger={1} />);

    act(() => { layout.scrollTop = 100; fireEvent.scroll(scroller); });
    expect(screen.getByTestId("at-bottom")).toHaveTextContent("false");

    layout.scrollHeight = 1500;
    rerender(<Harness trigger={2} />);
    expect(layout.scrollTop).toBe(100); // 읽던 위치 유지
    expect(screen.getByTestId("at-bottom")).toHaveTextContent("false");
  });

  it("버튼으로 맨 아래로 돌아가면 다시 따라간다", () => {
    layout.scrollHeight = 1000; layout.scrollTop = 0;
    const { rerender } = render(<Harness trigger={0} />);
    const scroller = screen.getByTestId("scroller");
    mockLayout(scroller);
    rerender(<Harness trigger={1} />);
    act(() => { layout.scrollTop = 100; fireEvent.scroll(scroller); });

    fireEvent.click(screen.getByRole("button", { name: "맨 아래로" }));
    expect(layout.scrollTop).toBe(600);
    expect(screen.getByTestId("at-bottom")).toHaveTextContent("true");

    layout.scrollHeight = 1200;
    rerender(<Harness trigger={2} />);
    expect(layout.scrollTop).toBe(800);
  });

  it("스스로 바닥 근처까지 내려오면(임계값 이내) 따라가기를 재개한다", () => {
    layout.scrollHeight = 1000; layout.scrollTop = 0;
    const { rerender } = render(<Harness trigger={0} />);
    const scroller = screen.getByTestId("scroller");
    mockLayout(scroller);
    rerender(<Harness trigger={1} />);
    act(() => { layout.scrollTop = 100; fireEvent.scroll(scroller); });

    act(() => { layout.scrollTop = 580; fireEvent.scroll(scroller); }); // 바닥(600)에서 20px
    expect(screen.getByTestId("at-bottom")).toHaveTextContent("true");

    layout.scrollHeight = 1100;
    rerender(<Harness trigger={2} />);
    expect(layout.scrollTop).toBe(700);
  });
});
