# AI 대화 평가

일상적인 코드 수정은 저장소 루트에서 `bun test ./tests/chat`로 확인하세요. 여기 있는 실행 도구는 실제 Gemini 응답을 비교할 때 사용합니다.

## 사례 추가하기

1. [대화 사례 문서](../docs/chat-cases.md)에서 좋은 답변과 실패 조건을 확인합니다.
2. [cases/chatCases.ts](cases/chatCases.ts)에 상황과 확인 조건을, [cases/goldAnswers.ts](cases/goldAnswers.ts)에 비교할 답변을 기록합니다. 프로필과 목표를 재현하는 데이터는 [cases/fixture.ts](cases/fixture.ts)에 있습니다.
3. [단일 대화 예시](cases/new-cases.md)와 [여러 턴의 대화 예시](cases/new-cases-multiturn.md)를 참고할 수 있습니다. 실제 사용자 대화나 개인정보는 예시에 넣지 마세요.
4. `bun test ./tests/chat/chatCompanionPrimer.test.ts`로 사례와 기준이 맞물리는지 확인합니다.

## 실제 모델과 비교하기

테스트용 `GEMINI_API_KEY`가 필요합니다. 호출 비용이 발생할 수 있습니다. 키와 생성된 결과는 공개 저장소에 넣지 마세요.

| 저장소 루트에서 실행 | 확인할 내용 | 코드 |
| --- | --- | --- |
| `bun run chat:eval` | 대화 상황별 응답과 평가 결과 | [run.ts](run.ts) |
| `bun run chat:pick` | 여러 답변 후보를 `eval/out/pick.html`에서 비교 | [generate.ts](generate.ts) |
| `bun run memories:preview` | 온보딩 답변으로 생성한 미래의 기억 | [memories.ts](memories.ts) |
