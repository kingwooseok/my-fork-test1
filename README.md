# 테트리스 — 소프트웨어랩 HW13

[실습 저장소](https://github.com/kingwooseok/my-fork-test1)

수업에서 제공한 [aikiho/fork-test1](https://github.com/aikiho/fork-test1)의 HTML/JavaScript 뼈대 코드를 포크하여 완성한 브라우저 테트리스입니다. 기존 보드 크기, 7종 블록, 색상, 기본 함수 이름을 유지하고 Codex와 함께 게임 로직과 추가 기능을 구현했습니다.

## 실행

`index.html`을 브라우저에서 열면 바로 시작합니다. 별도 설치나 외부 라이브러리가 필요하지 않습니다. 로컬 서버를 사용할 때는 저장소 폴더에서 `python -m http.server 8000`을 실행하고 `http://localhost:8000`에 접속합니다.

| 입력 | 동작 |
| --- | --- |
| ← / → | 좌우 이동 |
| ↑ | 시계 방향 90도 회전 |
| ↓ | 빠른 하강 |
| C | 블록 보관 또는 교환 |
| 새 게임 / 다시 시작 | 점수와 게임판 초기화 |

## 구현한 기본 기능

- 10 × 20 게임판, 7종 블록 생성, 자동 하강
- 벽·바닥·쌓인 블록 충돌 검사 및 회전 충돌 시 회전 취소
- 블록 고정, 여러 줄 동시 제거, 점수·레벨·라인 표시
- 1/2/3/4줄 제거 시 100/300/500/800 × 현재 레벨 점수
- 누적 10줄마다 레벨 증가, 하강 간격 1,000ms에서 최소 100ms까지 감소
- 생성 위치가 막히면 게임 종료, 재시작 시 기존 애니메이션 취소

## 추가 기능 3개

1. **다음 블록 미리보기**: 다음 블록을 별도 Canvas에 표시하고 현재 블록이 고정되면 그대로 사용합니다.
2. **홀드**: C키로 현재 블록을 보관하거나 교환합니다. 블록이 고정되기 전에는 한 번만 사용할 수 있으며, 꺼낸 블록은 원래 모양과 시작 위치로 돌아옵니다.
3. **고스트 블록**: 현재 블록을 움직이지 않고 착지 위치를 계산하여 점선으로 표시합니다. 이동·회전·홀드 후 위치가 갱신됩니다.

## 검증

Node.js가 설치된 환경에서 다음 명령을 실행합니다.

```sh
node tests/game.test.cjs
```

실제 `index.html`의 스크립트를 불러와 충돌, 회전, 다중 줄 제거, 레벨 갱신, 홀드 제한, 고스트 위치, 게임 종료, 재시작 시 단일 애니메이션 루프 등 17개 항목을 검사합니다. 브라우저에서도 방향키·C키 조작, 블록 고정, 게임 종료와 다시 시작을 확인했습니다.

## 본인 포크 안에서 작업하기

```sh
git clone https://github.com/kingwooseok/my-fork-test1.git
cd my-fork-test1
git config remote.origin.pushurl https://github.com/kingwooseok/my-fork-test1.git
git config remote.pushDefault origin
git config push.default simple
git config core.hooksPath .githooks
git switch -c KimWooseok/tetris-vibe
```

`origin`의 fetch/push 주소는 모두 본인 저장소입니다. `.githooks/pre-push`는 `kingwooseok/my-fork-test1` 이외 주소로의 push를 거부합니다. 새로 clone한 작업 폴더에서는 위 `core.hooksPath` 설정을 적용해야 합니다.

수정 후 작업 브랜치를 push하고 **kingwooseok/my-fork-test1의 main**을 대상으로 Pull Request를 생성하여 병합합니다. 교수님 원본 저장소에는 push하거나 PR을 만들지 않습니다.

```sh
git add index.html README.md tests .githooks
git commit -m "Complete Tetris with next preview, hold and ghost piece"
git push -u origin KimWooseok/tetris-vibe
# GitHub에서 본인 포크 내부 PR을 main으로 병합
git switch main
git pull --ff-only origin main
```
