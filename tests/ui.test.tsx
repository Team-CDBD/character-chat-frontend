import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Button, Field } from "../components/ui";
import { useState } from "react";

describe("공통 UI", () => {
  it("버튼 클릭 이벤트를 호출한다", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(<Button onClick={onClick}>저장</Button>);
    await user.click(screen.getByRole("button", { name: "저장" }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("비활성화된 버튼은 클릭할 수 없다", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(<Button disabled onClick={onClick}>저장</Button>);
    await user.click(screen.getByRole("button", { name: "저장" }));
    expect(onClick).not.toHaveBeenCalled();
  });

  it("입력값 변경을 부모 콜백으로 전달한다", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    function TestComponent() {
      const [email, setEmail] = useState("");

      return (
        <Field
          label="이메일"
          value={email}
          onChange={(value) => {
            onChange(value);
            setEmail(value);
          }}
        />
      );
    }

    render(<TestComponent />);

    await user.type(
      screen.getByLabelText("이메일"),
      "test@example.com"
    );

    expect(onChange).toHaveBeenLastCalledWith(
      "test@example.com"
    );
  });
});
