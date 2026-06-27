# OpenKnowledge 프로젝트 심층 분석 통합 문서

- 대상 저장소: `https://github.com/inkeep/open-knowledge`
- 문서 형식: Markdown 통합본
- 작성 기준일: 2026-06-26
- 목적: GitHub 저장소와 공식 문서 기준으로 OpenKnowledge 프로젝트의 기능, 사용법, 아키텍처, 운영, 테스트, 개선 포인트를 한 파일에서 이해할 수 있도록 정리합니다.

---

## 목차

1. [조사 범위와 핵심 결론](#1-조사-범위와-핵심-결론)
2. [프로젝트 개요](#2-프로젝트-개요)
3. [주요 기능](#3-주요-기능)
4. [상위 아키텍처](#4-상위-아키텍처)
5. [디렉터리 구조와 패키지 역할](#5-디렉터리-구조와-패키지-역할)
6. [기술 스택](#6-기술-스택)
7. [설치와 실행](#7-설치와-실행)
8. [CLI 사용법](#8-cli-사용법)
9. [MCP 사용법](#9-mcp-사용법)
10. [환경변수와 설정](#10-환경변수와-설정)
11. [데이터 모델과 파일 기반 영속성](#11-데이터-모델과-파일-기반-영속성)
12. [보안과 권한](#12-보안과-권한)
13. [운영과 배포](#13-운영과-배포)
14. [테스트 전략](#14-테스트-전략)
15. [개발 및 기여 흐름](#15-개발-및-기여-흐름)
16. [CI/CD 구성](#16-cicd-구성)
17. [문제점과 개선 제안](#17-문제점과-개선-제안)
18. [실무 적용 시나리오](#18-실무-적용-시나리오)
19. [확인된 공백과 주의사항](#19-확인된-공백과-주의사항)
20. [참고 출처](#20-참고-출처)

---

## 1. 조사 범위와 핵심 결론

이 문서는 공개 저장소의 공식 파일과 공식 문서를 우선 근거로 작성한 OpenKnowledge 프로젝트 분석 문서입니다. 검토 범위는 저장소 README, CONTRIBUTING, AGENTS, 루트 및 각 패키지의 `package.json`, `turbo.json`, `.bun-version`, `.env.example`, `.github/workflows/*`, 그리고 공식 문서의 CLI, Configuration, MCP, Core Concepts, Ignore patterns, Assets and embeds 관련 페이지입니다.

핵심 결론은 다음과 같습니다.

| 항목 | 결론 |
|---|---|
| 제품 성격 | 로컬 우선(local-first) Markdown 에디터이자 LLM Wiki |
| 핵심 철학 | 파일 시스템이 데이터베이스 역할을 수행 |
| 주요 사용자 | 개발자, 문서 관리자, AI 에이전트 기반 지식관리 사용자 |
| 주요 통합 | Claude, Codex, Cursor 등 MCP 지원 클라이언트 |
| 자동화 표면 | REST API보다 CLI와 MCP 도구군 중심 |
| 저장 방식 | Markdown 파일, 자산 파일, `.ok/` 설정, `.okignore`, Git 히스토리 |
| 개발 구조 | Bun + TypeScript + Turbo 기반 모노레포 |
| 주요 패키지 | `app`, `cli`, `core`, `desktop`, `plugin`, `server`, `docs` |
| 라이선스 | GPL-3.0-or-later |
| 명확히 확인되지 않은 항목 | Dockerfile, 공개 REST API 목록, 정량 테스트 커버리지, 독립 RBAC 모델 |

OpenKnowledge는 일반적인 웹 기반 지식관리 SaaS라기보다, 로컬 파일을 중심으로 지식 베이스를 구성하고 여기에 Git/GitHub, AI 에이전트, MCP, 검색, 문서 그래프를 결합한 개발자 친화형 지식 작업 환경에 가깝습니다.

---

## 2. 프로젝트 개요

OpenKnowledge는 **로컬 우선 Markdown 에디터 + LLM Wiki + AI 에이전트 협업 도구**입니다. 사용자는 Markdown 파일을 직접 소유하면서 WYSIWYG 편집, 링크 그래프, 백링크, 검색, Git 기반 버전 관리, MCP 기반 AI 자동화를 함께 사용할 수 있습니다.

### 2.1 제품의 목적

OpenKnowledge의 목적은 다음 세 가지를 동시에 제공하는 것입니다.

1. 사람이 쓰기 좋은 현대적 Markdown 편집기
2. AI 에이전트가 읽고 쓰기 좋은 구조화된 지식 베이스
3. Git/GitHub와 함께 운영하기 좋은 로컬 우선 협업 워크플로

즉, 단순 문서 편집기가 아니라 사람이 쓰는 문서와 AI가 조작하는 지식 베이스를 같은 파일 구조 안에서 다루는 도구입니다.

### 2.2 제품 포지셔닝

OpenKnowledge는 다음과 같이 이해할 수 있습니다.

- Obsidian과 유사한 로컬 Markdown 지식 베이스
- Git 기반 협업 문서 저장소
- Claude, Codex, Cursor 같은 AI 도구와 연결되는 MCP 서버
- AI 에이전트가 문서를 검색·작성·수정할 수 있는 지식 엔진
- 개발팀의 스펙, SOP, 문서, 지식 자산을 구조화하는 작업 공간

### 2.3 핵심 차별점

가장 큰 차별점은 **파일 시스템을 데이터베이스로 본다**는 점입니다.

일반적인 SaaS형 문서 도구는 문서 내용을 서버 DB에 저장합니다. 반면 OpenKnowledge는 사용자의 프로젝트 디렉터리 안에 Markdown, 이미지, PDF, 설정 파일, Git 히스토리를 두고, 애플리케이션은 그 위에서 편집·검색·링크·버전 관리 기능을 제공합니다.

이 구조는 다음 장점을 가집니다.

- 원본 문서를 사용자가 직접 소유합니다.
- Markdown 파일이기 때문에 다른 에디터와도 호환됩니다.
- Git을 통해 버전 관리와 협업이 가능합니다.
- AI 에이전트가 파일 기반으로 문서를 읽고 수정하기 쉽습니다.
- 특정 SaaS DB에 갇히는 위험이 낮습니다.

반면 다음 한계도 있습니다.

- 대규모 중앙 권한 관리나 SaaS형 RBAC와는 성격이 다릅니다.
- Git 충돌, 로컬 파일 권한, 동기화 정책을 이해해야 합니다.
- 팀 운영 시 Git/GitHub 사용 경험이 필요합니다.

---

## 3. 주요 기능

### 3.1 Markdown 편집 기능

OpenKnowledge는 Markdown을 중심으로 작동합니다.

주요 편집 기능은 다음과 같습니다.

- WYSIWYG Markdown 편집
- 소스 모드와 렌더링 모드 공존
- Markdown 링크 처리
- 위키형 링크 및 임베드 처리
- 이미지, PDF, 오디오, 비디오 등 자산 관리
- 폴더 속성 및 템플릿 관리
- 숨김 파일과 ignore pattern 처리

실무적으로는 문서 작성자가 Markdown 문법을 완전히 몰라도 편집할 수 있고, 개발자나 AI 에이전트는 Markdown 원본을 직접 다룰 수 있는 구조입니다.

### 3.2 AI 및 자동화 기능

OpenKnowledge의 중요한 특징은 MCP 기반 AI 통합입니다.

지원되는 자동화 기능은 다음과 같습니다.

- MCP 서버 제공
- Claude, Codex, Cursor 등 MCP 지원 클라이언트 연동
- 문서 검색
- 문서 생성, 수정, 삭제, 이동
- 폴더 및 템플릿 조작
- 링크 그래프 조회
- 문서 히스토리 조회
- 버전 복원
- 공유 링크 생성
- 충돌 조회 및 해결
- 워크플로 실행
- 의미 검색 옵션

AI 에이전트는 이 도구군을 통해 단순 질의응답을 넘어 실제 문서 구조를 변경할 수 있습니다.

### 3.3 협업 및 버전 관리 기능

OpenKnowledge는 Git/GitHub와 결합됩니다.

주요 협업 기능은 다음과 같습니다.

- Git 기반 히스토리
- 문서 단위 버전 복원
- 프로젝트 체크포인트
- GitHub 동기화
- 충돌 감지 및 해결
- 에이전트 활동 추적
- 편집 요약 저장
- 팀 공유 링크 생성

이 구조는 "문서 작업도 소프트웨어 개발처럼 버전 관리한다"는 접근에 가깝습니다.

---

## 4. 상위 아키텍처

OpenKnowledge는 개념적으로 세 계층으로 이해할 수 있습니다.

1. **Surface Layer**  
   사용자가 접하는 웹 앱, 데스크톱 앱, CLI, AI 클라이언트

2. **Knowledge Engine Layer**  
   Markdown 처리, 링크 그래프, 검색, 설정, 템플릿, Git 연동, MCP 도구, 충돌 처리

3. **Persistence Layer**  
   Markdown 파일, 자산 파일, `.ok/` 설정, `.okignore`, Git 히스토리

### 4.1 아키텍처 다이어그램

```mermaid
flowchart TB
    User[사용자]
    Agent[AI 에이전트]
    CLI[CLI ok]
    Desktop[Electron Desktop]
    WebApp[Web App Vite/React]
    MCP[MCP Server]
    Server[Local Knowledge Server]
    Core[Core Domain Logic]
    FS[Markdown / Assets / .ok config]
    Git[Git / GitHub Sync]

    User --> Desktop
    User --> WebApp
    User --> CLI

    Agent --> MCP
    CLI --> MCP
    Desktop --> Server
    WebApp --> Server
    MCP --> Server

    Server --> Core
    Desktop --> Core
    WebApp --> Core
    CLI --> Core

    Core --> FS
    Server --> Git
    Core --> Git
```

### 4.2 해석

이 구조에서 핵심은 `core`와 `server`입니다.

- `core`는 문서, 설정, 검색, 템플릿, Markdown 처리 같은 도메인 규칙을 담당합니다.
- `server`는 로컬 서버, MCP, 협업, 에이전트 상태, 파일 시스템 접근, Git 관련 처리를 담당합니다.
- `app`, `desktop`, `cli`는 각각 사용자 진입점입니다.

---

## 5. 디렉터리 구조와 패키지 역할

### 5.1 모노레포 구조

```text
open-knowledge/
├─ packages/
│  ├─ app/        # 웹 앱 및 편집기 UI
│  ├─ cli/        # npm 배포 CLI 및 ok 명령
│  ├─ core/       # 공통 도메인 로직
│  ├─ desktop/    # Electron 데스크톱 앱
│  ├─ plugin/     # 에이전트 통합 패키지
│  └─ server/     # 로컬 협업/지식 서버
├─ docs/          # 공식 문서 사이트
├─ .github/       # 워크플로, PR 템플릿, 보안 정책
├─ package.json   # 워크스페이스 루트
├─ turbo.json     # Turbo task graph
├─ biome.jsonc    # 포맷/정적 분석 설정
└─ .bun-version   # Bun 버전 고정
```

### 5.2 패키지별 역할

| 패키지 | 역할 | 비고 |
|---|---|---|
| `packages/app` | 브라우저 기반 편집기 UI | Vite/React 기반 |
| `packages/cli` | `ok` 명령 제공 | npm 공개 패키지 |
| `packages/core` | 검색, Markdown, 설정, 템플릿, 공통 타입 | 핵심 도메인 |
| `packages/desktop` | Electron 앱 | macOS 배포 중심 |
| `packages/plugin` | 통합 패키지 | 공개 정보 제한적 |
| `packages/server` | 로컬 서버, MCP, 협업 엔진 | Hocuspocus/Yjs 기반 |
| `docs` | 문서 사이트 | Next.js/Fumadocs 계열 |

### 5.3 우선적으로 읽을 소스

| 파일/경로 | 읽어야 하는 이유 |
|---|---|
| `README.md` | 제품 설명과 설치 요약 |
| `CONTRIBUTING.md` | 외부 기여 흐름과 개발 setup |
| `AGENTS.md` | 저장소 구조와 내부 mirror 구조 설명 |
| `package.json` | 루트 scripts와 workspace 구조 |
| `turbo.json` | 빌드/테스트 task graph |
| `packages/cli/src/cli.ts` | CLI 진입점 |
| `packages/core/src/index.ts` | core export 진입점 |
| `packages/core/src/server.ts` | 서버 연계용 core export |
| `packages/server/src/index.ts` | 서버 export 진입점 |
| `packages/server/src/mcp/*` | MCP 도구 구현 |
| `packages/app/src/App.tsx` | 메인 앱 컴포넌트 |
| `packages/desktop/src/main/index.ts` | Electron main entry |
| `.github/workflows/*` | 릴리스와 자동화 흐름 |

---

## 6. 기술 스택

### 6.1 언어와 런타임

- TypeScript
- Node.js 24+
- Bun 1.3.13+

### 6.2 프런트엔드

- React
- Vite
- Tailwind 계열
- TipTap
- Lingui(i18n)

### 6.3 데스크톱

- Electron
- electron-vite
- electron-builder
- electron-updater

### 6.4 서버 및 협업

- Hocuspocus Server
- Yjs
- WebSocket(`ws`)
- simple-git

### 6.5 문서 처리와 검색

- unified
- remark
- rehype
- mdast
- micromark
- MDX 관련 패키지
- Orama 검색 엔진
- Mermaid
- Zod / AJV 계열 검증 도구

### 6.6 개발 도구

- Turbo
- Biome
- Oxlint
- Playwright
- Changesets
- Husky
- Knip

---

## 7. 설치와 실행

### 7.1 공식 요구사항

| 항목 | 요구사항 | 비고 |
|---|---|---|
| Bun | 1.3.13+ | `.bun-version` 기준 |
| Node.js | 24+ | 루트 및 주요 패키지 기준 |
| Git | 필요 | 히스토리, 복구, GitHub sync에 사용 |
| 패키지 매니저 | npm 또는 Bun | 사용자 설치는 npm, 개발은 Bun 중심 |
| 운영체제 | macOS, Linux, Intel Mac 중심 | Windows 표기는 문서 간 차이 있음 |

### 7.2 최종 사용자 설치

#### macOS 데스크톱 앱

macOS에서는 데스크톱 앱 설치가 가장 자연스러운 사용 경로입니다.

일반적인 흐름은 다음과 같습니다.

```bash
# DMG 다운로드 후 Applications로 이동
# 이후 앱 실행
```

#### CLI + 웹 앱

CLI 기반으로 사용할 경우 다음 흐름을 따릅니다.

```bash
npm install -g @inkeep/open-knowledge

cd your-project
ok init
ok start --open
```

### 7.3 프로젝트 초기화

`ok init`은 현재 폴더를 OpenKnowledge 프로젝트로 초기화합니다.

주요 동작은 다음과 같습니다.

- `.ok/` 디렉터리 생성
- 프로젝트 설정 스캐폴딩
- 감지된 AI 편집기와 MCP 서버 연결
- Claude Code, Cursor, Codex 등 MCP 지원 도구와의 연결 준비

### 7.4 단일 파일 열기

프로젝트 전체를 초기화하지 않고 단일 Markdown 파일을 열 수도 있습니다.

```bash
ok open ./notes/idea.md
```

다만 이 경우 버전 히스토리나 AI로 열기 같은 프로젝트 부가 기능은 제한될 수 있습니다.

### 7.5 GitHub 저장소에서 시작

```bash
ok clone owner/repo
ok clone owner/repo -b feature-branch
```

비공개 저장소는 먼저 인증이 필요합니다.

```bash
ok auth login
```

### 7.6 로컬 개발 환경

```bash
bun install
bun run check
```

전체 빌드:

```bash
bun run build
```

앱 개발 서버:

```bash
bun run --filter @inkeep/open-knowledge-app dev
```

문서 사이트 개발 서버:

```bash
cd docs
bun run dev
```

---

## 8. CLI 사용법

OpenKnowledge의 대표 CLI 명령은 `ok`입니다.

### 8.1 주요 명령

| 명령 | 설명 |
|---|---|
| `ok init` | 현재 폴더를 OpenKnowledge 프로젝트로 초기화 |
| `ok start --open` | 로컬 서버를 실행하고 브라우저로 편집기 열기 |
| `ok open <file>` | 단일 파일 열기 |
| `ok clone owner/repo` | GitHub 저장소 복제 후 시작 |
| `ok auth login` | GitHub 인증 |
| `ok status` | 현재 프로젝트 서버/UI 상태 확인 |
| `ok ps` | 실행 중인 OpenKnowledge 서버 목록 확인 |
| `ok stop` | 서버 중지 |
| `ok clean` | stale lock 정리 |
| `ok diagnose` | 진단 정보 수집 |
| `ok bug-report` | 지원용 번들 생성 |
| `ok config validate` | 병합 설정 검증 |
| `ok mcp` | MCP 진입점 |

### 8.2 서버 관리 예시

```bash
# 프로젝트 초기화
ok init

# 브라우저로 편집기 열기
ok start --open

# 현재 프로젝트 서버 상태 확인
ok status

# 모든 OpenKnowledge 서버 확인
ok ps

# 현재 프로젝트 서버 종료
ok stop

# stale lock 정리
ok clean
```

### 8.3 개발용 루트 명령

| 목적 | 명령 |
|---|---|
| 전체 빌드 | `bun run build` |
| 타입 검사 | `bun run typecheck` |
| 린트 | `bun run lint` |
| 전체 테스트 | `bun run test` |
| PR 게이트 수준 검사 | `bun run check` |
| 확장 검사 | `bun run check:full:parallel` |
| 데스크톱 빌드 | `bun run build:desktop` |
| 데스크톱 패키징 디렉터리 | `bun run build:desktop:dir` |

---

## 9. MCP 사용법

### 9.1 MCP의 의미

MCP는 Model Context Protocol의 약자로, AI 클라이언트가 외부 도구와 표준화된 방식으로 연결되도록 하는 프로토콜입니다.

OpenKnowledge에서 MCP는 AI 에이전트가 문서 저장소를 검색하고 수정하는 공식 자동화 표면입니다. 공개 문서 기준으로 OpenKnowledge의 자동화 인터페이스는 REST API보다 MCP 도구군에 더 집중되어 있습니다.

### 9.2 대표 MCP 도구

| 도구 | 역할 |
|---|---|
| `exec` | 명령 실행 또는 내부 작업 수행 |
| `search` | 문서 검색 |
| `links` | 링크 그래프 조회 |
| `history` | 문서 히스토리 조회 |
| `config` | 설정 조회 |
| `palette` | 명령 팔레트 관련 기능 |
| `preview_url` | 미리보기 URL 생성 |
| `share_link` | 공유 링크 생성 |
| `write` | 문서 생성 |
| `edit` | 문서 수정 |
| `delete` | 문서 삭제 |
| `move` | 문서 이동 |
| `checkpoint` | 체크포인트 생성 |
| `restore_version` | 버전 복원 |
| `conflicts` | 충돌 조회 |
| `resolve_conflict` | 충돌 해결 |
| `workflow` | 워크플로 실행 |

### 9.3 MCP 검색 예시

```json
{
  "tool": "search",
  "args": {
    "query": "semantic search",
    "semantic": false
  }
}
```

예상 응답 예시:

```json
{
  "results": [
    {
      "path": "docs/semantic-search.md",
      "title": "Semantic search",
      "score": 0.91
    }
  ]
}
```

### 9.4 MCP 문서 생성 예시

```json
{
  "tool": "write",
  "args": {
    "document": {
      "path": "wiki/architecture.md",
      "content": "# Architecture\n\n초안입니다."
    },
    "summary": "아키텍처 문서 초안 작성"
  }
}
```

예상 응답 예시:

```json
{
  "document": {
    "ok": true,
    "path": "wiki/architecture.md"
  },
  "previewUrl": "/#/wiki/architecture.md"
}
```

### 9.5 MCP 문서 수정 예시

```json
{
  "tool": "edit",
  "args": {
    "document": {
      "path": "wiki/architecture.md",
      "frontmatter": {
        "title": "Architecture",
        "tags": ["system", "design"]
      }
    },
    "summary": "frontmatter 보강"
  }
}
```

### 9.6 충돌 확인 예시

```json
{
  "tool": "conflicts",
  "args": {
    "kind": "list"
  }
}
```

---

## 10. 환경변수와 설정

### 10.1 루트 개발용 `.env.example`

| 변수 | 용도 | 비고 |
|---|---|---|
| `OTEL_SDK_DISABLED` | 서버 측 OpenTelemetry 활성화 제어 | 기본 비활성 |
| `VITE_OTEL_ENABLED` | 프런트엔드 Vite OTEL 활성화 | 기본 비활성 |
| `OTEL_EXPORTER_OTLP_ENDPOINT` | OTLP endpoint | 기본 `http://localhost:4318` |
| `VITE_PORT` | Vite dev server 포트 | 기본 5173 |

### 10.2 문서화된 환경 전용 변수

| 변수 | 설명 |
|---|---|
| `HOST` | 서버 바인드 호스트 |
| `PORT` | 서버 바인드 포트 |
| `OK_MCP_AUTOSTART` | `0`이면 MCP 서버 자동 시작 비활성화 |
| `OK_LOG_LEVEL` | 로그 레벨 |
| `OPEN_KNOWLEDGE_GITHUB_CLIENT_ID` | GitHub OAuth App client ID override |
| `OK_SHOWALL_MAX_ENTRIES` | 사이드바 disk-walk 최대 항목 수 |
| `OK_BRIDGE_TOLERANCE_TELEMETRY` | tolerance telemetry JSONL 기록 |
| `OTEL_SDK_DISABLED` | OTLP push 게이트 |
| `OK_EMBEDDINGS_API_KEY` | 의미 검색용 embedding provider API key |

### 10.3 docs 사이트 전용 `.env.example`

| 변수 | 설명 |
|---|---|
| `NEXT_PUBLIC_INKEEP_API_KEY` | docs 사이트 공개 API 키 |
| `NEXT_PUBLIC_POSTHOG_KEY` | PostHog 키 |
| `NEXT_PUBLIC_POSTHOG_HOST` | PostHog 호스트 |

### 10.4 설정 예시

```yaml
# .ok/config.yml
content:
  dir: wiki

telemetry:
  localSink:
    enabled: true
    spans:
      maxBytes: 52428800

search:
  semantic:
    enabled: true
    baseUrl: https://api.openai.com/v1
    model: text-embedding-3-small
```

### 10.5 `.okignore` 예시

```gitignore
# .okignore
drafts/
*.draft.md
vendor-notes/
```

---

## 11. 데이터 모델과 파일 기반 영속성

### 11.1 해석 기준

OpenKnowledge는 전통적인 RDB 기반 애플리케이션이 아니라 **파일 시스템 기반 지식 엔진**입니다. 따라서 ERD는 실제 DB 테이블 구조가 아니라 공식 문서와 코드 구조를 바탕으로 재구성한 개념 모델로 이해해야 합니다.

### 11.2 주요 엔터티

- Project
- Document
- Folder
- FolderProperties
- Template
- Asset
- Config
- ChangeRecord
- Conflict
- ShareLink
- EmbeddingIndex

### 11.3 개념 ERD

```mermaid
erDiagram
    Project ||--o{ Folder : contains
    Project ||--o{ Document : contains
    Project ||--o{ Asset : contains
    Project ||--|| Config : uses
    Project ||--o{ ChangeRecord : records
    Project ||--o{ Conflict : may_have
    Project ||--o{ ShareLink : may_generate

    Folder ||--o{ Document : groups
    Folder ||--o{ Template : owns
    Folder ||--|| FolderProperties : has

    Document }o--o{ Document : links_to
    Document ||--o{ ChangeRecord : versioned_by
    Document ||--o{ Conflict : conflicts_on
    Document ||--o| EmbeddingIndex : indexed_as

    Asset ||--o{ ChangeRecord : versioned_by
    Template ||--o{ Document : instantiates
```

### 11.4 엔터티 설명

#### Project

OpenKnowledge가 다루는 최상위 작업 단위입니다. `.ok/config.yml`, `.ok/local/config.yml`, `.okignore`, Git 상태를 포함합니다.

#### Document

Markdown 문서입니다. 링크와 백링크 그래프의 노드이며, 히스토리, 복원, 검색의 대상입니다.

#### Folder / FolderProperties

폴더는 자체 속성과 템플릿 계층을 가질 수 있습니다. 폴더 메타데이터는 `.ok/frontmatter.yml`에 저장되고, 템플릿은 `.ok/templates/` 아래에 둘 수 있습니다.

#### Asset

이미지, PDF, 오디오, 비디오 등 파일 자산입니다. 문서와 함께 1급 콘텐츠로 취급됩니다.

#### ChangeRecord

Git 기반 히스토리와 에이전트 편집 요약을 통해 변경 내역을 보관하는 개념적 엔터티입니다.

#### Conflict

GitHub sync 충돌 상태를 나타냅니다. 문서 단위 조회와 해결이 가능합니다.

#### EmbeddingIndex

의미 검색이 켜진 경우 문서 임베딩 캐시와 인덱스를 표현하는 개념 엔터티입니다.

---

## 12. 보안과 권한

### 12.1 인증

공개 문서 기준으로 확인되는 인증 관련 요소는 다음과 같습니다.

- GitHub private repo clone 및 sync를 위한 인증
- CLI의 GitHub OAuth device flow 관련 의존성
- OS keyring 저장소 사용
- `ok auth login` 제공

### 12.2 권한 모델

OpenKnowledge에 별도 SaaS형 RBAC 모델이 명확히 문서화되어 있지는 않습니다. 실무적으로는 다음 세 층으로 해석하는 것이 적절합니다.

1. **로컬 파일 접근 권한**  
   사용자의 OS 계정과 파일 시스템 권한이 통제합니다.

2. **Git/GitHub 권한**  
   원격 협업은 저장소 권한에 종속됩니다.

3. **앱 내부 상태 제약**  
   충돌 상태 문서나 복원 대상 문서에 대해 앱 내부 규칙이 적용됩니다.

즉, OpenKnowledge 자체가 독립적인 기업용 권한관리 시스템을 제공한다기보다, 로컬 파일 권한과 GitHub 권한 모델을 활용하는 구조에 가깝습니다.

### 12.3 민감정보 처리

주의할 점은 다음과 같습니다.

- 자격증명은 OS keyring을 사용하는 구조입니다.
- telemetry local sink는 기본 활성화될 수 있으므로 민감 프로젝트에서는 설정을 검토해야 합니다.
- credential 계열 속성은 redact 대상으로 관리해야 합니다.
- AI 에이전트 편집 summary는 Git 히스토리에 남을 수 있으므로 비밀값이나 개인정보를 넣지 않는 것이 좋습니다.
- 의미 검색을 사용할 경우 embedding provider로 나가는 데이터 범위를 검토해야 합니다.

### 12.4 권장 보안 설정

민감한 프로젝트에서는 다음 구성을 권장합니다.

```yaml
telemetry:
  localSink:
    enabled: false
```

추가 권장사항은 다음과 같습니다.

- `.okignore`에 민감 폴더 추가
- private repo 권한 최소화
- 공유 링크 사용 전 저장소 권한 확인
- bug report 생성 전 로그와 경로에 민감정보 포함 여부 확인
- embedding API 사용 시 외부 전송 가능성을 검토

---

## 13. 운영과 배포

### 13.1 운영 모델

OpenKnowledge는 중앙집중형 서버 스케일아웃 제품이라기보다, 프로젝트별 로컬 서버와 파일 시스템을 기반으로 하는 로컬 우선 도구입니다.

운영 관점에서는 다음이 중요합니다.

- 프로젝트 루트 관리
- Git 저장소 상태 관리
- `.ok/` 설정 백업
- `.okignore` 정책 관리
- 의미 검색 사용 여부 결정
- GitHub sync 충돌 처리
- 로컬 서버와 포트 관리

### 13.2 로그와 진단

주요 진단 방법은 다음과 같습니다.

```bash
ok status
ok ps
ok diagnose
ok bug-report
```

OpenTelemetry 관련 변수와 local sink가 존재하므로 개발 및 문제 해결 시 추적 정보를 수집할 수 있습니다.

### 13.3 백업과 복구

백업과 복구는 Git 기반으로 이해하는 것이 좋습니다.

- Git 히스토리가 1차 백업 역할을 수행
- `history`와 `restore_version`으로 문서 복원
- `checkpoint`로 프로젝트 스냅샷 생성
- GitHub sync를 통해 원격 백업 가능
- 충돌은 `conflicts`와 `resolve_conflict`로 처리

### 13.4 스케일링 관점

OpenKnowledge의 스케일링은 서버 증설보다 콘텐츠 범위 관리가 중요합니다.

권장 방향은 다음과 같습니다.

- 큰 저장소는 `content.dir`로 범위 축소
- `.okignore`로 노이즈 제거
- 의미 검색은 필요한 프로젝트에만 선택적으로 활성화
- 팀 협업은 Git/GitHub 중심으로 분산 운영
- 데스크톱, CLI, 문서 사이트는 별도 배포 파이프라인으로 관리

### 13.5 Docker

공개 저장소 기준으로 Dockerfile이나 Docker Compose 기반 공식 운영 가이드는 확인되지 않았습니다.

따라서 Docker 사용법은 현재 기준으로 **미지정**으로 보는 것이 정확합니다.

---

## 14. 테스트 전략

OpenKnowledge는 테스트 범위가 상당히 세분화된 편입니다.

### 14.1 공식 테스트 실행 경로

루트 기준:

```bash
bun run test
bun run check
bun run check:full:parallel
```

패키지 단위:

```bash
# app
cd packages/app
bun run test
bun run test:dom

# core
cd packages/core
bun run test

# server
cd packages/server
bun run test

# desktop
cd packages/desktop
bun run test

# docs
cd docs
bun run test
```

### 14.2 테스트 유형

| 유형 | 목적 |
|---|---|
| unit | 로직 단위 검증 |
| DOM | 브라우저 렌더링 및 상호작용 검증 |
| integration | app-core-server 연동 검증 |
| conversion | Markdown/에디터 변환 정합성 |
| e2e | 전체 사용자 흐름 검증 |
| visual | UI 시각 회귀 |
| a11y | 접근성 |
| perf | 성능 회귀 |
| health | 파서와 문서 건강성 검증 |
| desktop smoke/build | 패키징과 업데이트 경로 확인 |

### 14.3 테스트 커버리지

공개 문서에서 정량 커버리지 수치나 badge는 확인되지 않았습니다. 따라서 커버리지 수치는 **미지정**입니다.

다만 테스트 유형과 회귀 게이트는 세분화되어 있어, 품질 관리 체계 자체는 비교적 성숙한 편으로 볼 수 있습니다.

### 14.4 로컬 개발 시 권장 테스트 순서

일반 수정:

```bash
bun run lint
bun run typecheck
bun run test
```

편집기, 변환, 문서 렌더링 수정 포함:

```bash
bun run check
bunx turbo run test:dom test:integration test:conversion
```

성능 민감 수정:

```bash
bunx turbo run test:perf:regression:unit test:health:unit test:health
```

---

## 15. 개발 및 기여 흐름

### 15.1 개발 환경 설정

```bash
bun install
bun run check
```

앱 개발:

```bash
bun run --filter @inkeep/open-knowledge-app dev
```

문서 사이트 개발:

```bash
cd docs
bun run dev
```

### 15.2 코드 품질 도구

| 도구 | 역할 |
|---|---|
| Biome | 포맷터 및 린트 |
| Oxlint | 추가 린트 |
| TypeScript | 타입 검사 |
| Turbo | task graph |
| Knip | unused/dependency hygiene |
| Husky | Git hook |
| Changesets | 릴리스 노트와 버전 관리 |
| Playwright | e2e, visual, a11y 테스트 |

### 15.3 PR 체크리스트

PR 작성 시 일반적으로 확인해야 할 항목은 다음과 같습니다.

- `bun run check` 실행
- 동작 변경 시 changeset 추가
- 사용자 영향이 있으면 문서 업데이트
- CONTRIBUTING 확인
- 라이선스 동의
- 테스트 결과와 변경 이유 명시

### 15.4 공개 PR의 특수 흐름

OpenKnowledge의 공개 PR 흐름은 일반 GitHub 프로젝트와 다소 다릅니다.

1. 공개 저장소에 PR 생성
2. 자동화가 내부 `agents-private` 저장소로 mirror PR 생성
3. 내부에서 유지보수자 리뷰 및 전체 CI 실행
4. 내부 merge 후 Copybara가 public 저장소로 동기화
5. public PR은 merge가 아니라 close 처리될 수 있음

외부 기여자 입장에서는 이 흐름이 낯설 수 있으므로, 기여 전 문서를 읽고 public PR이 close되는 구조를 이해해야 합니다.

---

## 16. CI/CD 구성

### 16.1 핵심 워크플로

| 워크플로 | 역할 |
|---|---|
| `release.yml` | beta/stable npm publish 중심 |
| `desktop-build.yml` | macOS DMG 빌드 |
| `desktop-release.yml` | signed/notarized DMG/ZIP 업로드 |
| `promote-stable.yml` | beta를 stable로 승격 |
| `monorepo-pr-bridge.yml` | public PR → internal mirror bridge |
| `claude-code-review.yml` | Claude 기반 PR 리뷰 |
| `stale.yml` | stale 관리 |

### 16.2 릴리스 전략

- beta는 `.changeset/**` 변경 시 자동 cadence로 발행됩니다.
- stable은 `promote-stable.yml`로 승격됩니다.
- npm Trusted Publishing 제약 때문에 publish는 사실상 `release.yml`에 집중됩니다.
- 데스크톱 앱은 별도 릴리스 워크플로로 signed/notarized artifact를 GitHub Release에 업로드합니다.

### 16.3 데스크톱 배포 특징

데스크톱 배포는 Apple signing과 notarization을 중요하게 다룹니다.

특징은 다음과 같습니다.

- unsigned build와 signed build 구분
- notarized artifact 업로드
- auto-update 경로에서 unsigned artifact를 허용하지 않도록 설계
- macOS 중심 배포 흐름

---

## 17. 문제점과 개선 제안

### 17.1 우선순위 상: 플랫폼 지원 표기 불일치

#### 관찰

README에는 Web app/CLI가 Windows를 포함하는 것처럼 보이는 설명이 있으나, 공식 CLI 문서는 Linux 또는 Intel Mac 중심으로 설명합니다.

#### 영향

- Windows 사용자가 설치 가능 여부를 오해할 수 있습니다.
- 기업 도입 시 지원 범위 판단이 어려워집니다.
- 이슈 등록이 반복될 수 있습니다.

#### 제안

- README, docs, npm README, release notes의 플랫폼 지원 표기를 통일합니다.
- `지원`, `실험적 지원`, `미검증`, `미지원`을 분리합니다.
- Windows 11에서의 공식 동작 여부를 별도 표로 제공합니다.

### 17.2 우선순위 상: 공개 API 표면 문서화 부족

#### 관찰

공식 자동화 표면은 MCP로 잘 설명되어 있지만, 내부 로컬 서버/HTTP layer의 공개 endpoint catalog는 명확히 문서화되어 있지 않습니다.

#### 영향

- 외부 시스템 연동 시 MCP 외 방법을 찾기 어렵습니다.
- REST API가 공개인지 내부용인지 판단이 어렵습니다.

#### 제안

- `Public automation surface` 문서를 추가합니다.
- REST가 내부용이면 명확히 "비공개/내부용"이라고 표기합니다.
- MCP 우선 사용 원칙과 호환성 경계를 제시합니다.

### 17.3 우선순위 상: Docker/컨테이너 개발 가이드 부재

#### 관찰

공개 루트 기준 Dockerfile은 확인되지 않았습니다.

#### 영향

- 컨테이너 기반 재현 환경을 원하는 사용자의 진입 장벽이 생깁니다.
- CI와 로컬 개발 환경 차이를 줄이기 어렵습니다.

#### 제안

- 공식 Dockerfile이 아니더라도 devcontainer 예시를 제공합니다.
- Node/Bun/Git 기반 최소 재현 스크립트를 제공합니다.
- Windows 사용자를 위해 WSL2 기반 가이드를 제공합니다.

### 17.4 우선순위 중: 외부 기여자 경험

#### 관찰

공개 PR이 내부 mirror로 이동하고 최종적으로 public PR이 close되는 구조입니다.

#### 영향

- 외부 기여자가 “왜 merge되지 않고 close되는가?”라고 혼란스러워할 수 있습니다.
- 리뷰 대화의 흐름을 추적하기 어려울 수 있습니다.

#### 제안

- PR 생성 직후 bot comment로 lifecycle을 설명합니다.
- public PR 상태를 추적할 수 있는 메시지를 추가합니다.
- CONTRIBUTING에 다이어그램을 추가합니다.

### 17.5 우선순위 중: 커버리지 수치 미공개

#### 관찰

테스트 종류는 풍부하지만 정량 커버리지 지표는 확인되지 않았습니다.

#### 영향

- 외부 참여자가 품질 상태를 수치로 판단하기 어렵습니다.
- 패키지별 위험도를 파악하기 어렵습니다.

#### 제안

- coverage badge 또는 패키지별 test scope 표를 제공합니다.
- flaky test와 안정 test를 분리해 관리합니다.

### 17.6 우선순위 하: plugin 패키지 문서화 부족

#### 관찰

`packages/plugin`은 존재하지만 공개 설명이 제한적입니다.

#### 영향

- 플러그인 생태계를 기대하는 사용자가 사용 목적을 파악하기 어렵습니다.

#### 제안

- plugin package의 목적, 공개 사용 가능 여부, 사용 시나리오를 명시합니다.
- 내부/실험용이면 그렇게 표시합니다.

---

## 18. 실무 적용 시나리오

### 18.1 개발팀의 스펙 기반 개발

OpenKnowledge는 개발팀의 요구사항, 설계 문서, PRD, ADR, API 문서, 테스트 계획을 Git과 함께 관리하는 데 적합합니다.

권장 구조:

```text
project-wiki/
├─ specs/
├─ adr/
├─ runbooks/
├─ api/
├─ troubleshooting/
├─ assets/
└─ .ok/
```

활용 방식:

- 사람이 OpenKnowledge UI로 문서 작성
- AI 에이전트가 MCP로 문서 검색 및 초안 작성
- GitHub PR로 문서 변경 리뷰
- 체크포인트로 릴리스별 지식 스냅샷 관리

### 18.2 AI 에이전트용 second brain

Claude, Codex, Cursor 같은 도구가 프로젝트 문서를 직접 읽고 수정할 수 있으므로, 개발자 개인의 second brain으로 활용할 수 있습니다.

예시 문서:

- 프로젝트 개요
- 코딩 규칙
- API 패턴
- 자주 쓰는 명령
- 장애 대응 메모
- 회의 요약
- 설계 결정 기록

### 18.3 스마트팩토리/산업 자동화 문서 관리

산업 자동화 프로젝트에서는 PLC, HMI, 설비 사양, 안전 요구사항, 도면 설명, 표준 운영 절차를 Markdown으로 정리하고 Git으로 변경 이력을 남길 수 있습니다.

예시 구조:

```text
factory-knowledge/
├─ equipment/
│  ├─ furnace/
│  ├─ plc/
│  ├─ hmi/
│  └─ safety/
├─ standards/
├─ maintenance/
├─ commissioning/
├─ vendor-docs/
└─ .ok/
```

활용 포인트:

- 설비별 문서 링크 그래프 구성
- 작업 표준서와 변경 이력 관리
- AI가 기존 문서를 검색해 점검표 초안 작성
- GitHub 권한으로 팀 공유 제어

### 18.4 사내 지식 베이스

SOP, 온보딩 문서, FAQ, 장애 대응 기록, 고객 대응 지식을 로컬 우선 방식으로 관리할 수 있습니다.

장점:

- Markdown 기반이라 이식성이 높음
- Git으로 변경 이력 추적 가능
- AI 에이전트가 문서를 직접 갱신 가능
- 중앙 SaaS DB 종속성이 낮음

주의점:

- 비개발자만 있는 조직에서는 Git 사용 장벽이 있을 수 있음
- 권한 관리를 GitHub와 OS 권한에 의존해야 함
- 문서 구조 설계가 중요함

---

## 19. 확인된 공백과 주의사항

공개 자료 기준으로 다음 항목은 명확히 확인되지 않았거나, 단정하기 어렵습니다.

- 공개 REST API 엔드포인트 카탈로그
- Dockerfile 및 Docker Compose 기반 운영 가이드
- 테스트 커버리지 정량 수치
- 독립적인 in-app RBAC 모델
- plugin 패키지의 공개 사용 시나리오 상세
- 프로젝트 전용 UI 스크린샷 세트의 정식 목록

반대로 다음 항목은 비교적 명확하게 확인됩니다.

- 로컬 우선, 파일 시스템 기반 영속성
- Git/GitHub 기반 히스토리·공유·충돌 처리
- MCP 중심 자동화 표면
- Bun 1.3.13+, Node.js 24+ 툴체인
- TypeScript 모노레포 구조
- `app`, `cli`, `core`, `desktop`, `plugin`, `server`, `docs` 패키지 분리
- Turbo 기반 빌드와 테스트
- macOS 데스크톱 앱 및 CLI 기반 웹 앱 경로
- PR bridge와 beta/stable publish 파이프라인

---

## 20. 참고 출처

아래 출처들은 본 문서 작성 시 검토 대상으로 삼은 공개 저장소 및 공식 문서입니다.

### GitHub 저장소

- https://github.com/inkeep/open-knowledge
- https://github.com/inkeep/open-knowledge/tree/main/packages
- https://github.com/inkeep/open-knowledge/tree/main/packages/app/src
- https://github.com/inkeep/open-knowledge/tree/main/packages/cli/src
- https://github.com/inkeep/open-knowledge/tree/main/packages/core/src
- https://github.com/inkeep/open-knowledge/tree/main/packages/desktop/src
- https://github.com/inkeep/open-knowledge/tree/main/packages/server/src
- https://github.com/inkeep/open-knowledge/tree/main/.github/workflows

### Raw 파일

- https://raw.githubusercontent.com/inkeep/open-knowledge/main/README.md
- https://raw.githubusercontent.com/inkeep/open-knowledge/main/package.json
- https://raw.githubusercontent.com/inkeep/open-knowledge/main/CONTRIBUTING.md
- https://raw.githubusercontent.com/inkeep/open-knowledge/main/AGENTS.md
- https://raw.githubusercontent.com/inkeep/open-knowledge/main/LICENSE
- https://raw.githubusercontent.com/inkeep/open-knowledge/main/.env.example
- https://raw.githubusercontent.com/inkeep/open-knowledge/main/docs/.env.example
- https://raw.githubusercontent.com/inkeep/open-knowledge/main/.github/PULL_REQUEST_TEMPLATE.md
- https://raw.githubusercontent.com/inkeep/open-knowledge/main/.github/SECURITY.md
- https://raw.githubusercontent.com/inkeep/open-knowledge/main/.github/workflows/release.yml
- https://raw.githubusercontent.com/inkeep/open-knowledge/main/.github/workflows/desktop-build.yml
- https://raw.githubusercontent.com/inkeep/open-knowledge/main/.github/workflows/desktop-release.yml
- https://raw.githubusercontent.com/inkeep/open-knowledge/main/packages/app/package.json
- https://raw.githubusercontent.com/inkeep/open-knowledge/main/packages/cli/package.json
- https://raw.githubusercontent.com/inkeep/open-knowledge/main/packages/core/package.json
- https://raw.githubusercontent.com/inkeep/open-knowledge/main/packages/desktop/package.json

### 공식 문서

- https://openknowledge.ai/docs/reference/cli
- https://openknowledge.ai/docs/reference/configuration
- https://openknowledge.ai/docs/reference/core-concepts
- https://openknowledge.ai/docs/reference/mcp

---

## 부록 A. 빠른 실행 체크리스트

### 사용자 실행

```bash
npm install -g @inkeep/open-knowledge
cd your-project
ok init
ok start --open
```

### 개발 환경

```bash
bun install
bun run check
bun run build
```

### 상태 확인

```bash
ok status
ok ps
ok diagnose
```

### 서버 종료

```bash
ok stop
ok clean
```

---

## 부록 B. 도입 판단 요약

### 도입에 적합한 경우

- Markdown 기반 문서 자산을 직접 소유하고 싶을 때
- Git/GitHub 기반 지식관리 흐름을 선호할 때
- AI 에이전트가 문서를 직접 검색·수정해야 할 때
- 개발 문서, 설계 문서, SOP, runbook을 코드처럼 관리하고 싶을 때
- 로컬 우선 구조와 이식성을 중시할 때

### 도입에 신중해야 하는 경우

- 비개발자 중심 조직에서 Git 사용 경험이 거의 없을 때
- 세밀한 SaaS형 RBAC와 중앙 관리자 기능이 핵심 요구사항일 때
- Docker 기반 공식 운영 가이드가 반드시 필요할 때
- Windows 공식 지원 상태가 명확해야 하는 환경일 때
- 공개 REST API가 반드시 필요한 연동 요구가 있을 때

### 종합 의견

OpenKnowledge는 단순 노트 앱이 아니라 **AI 시대의 파일 기반 지식 운영 도구**에 가깝습니다. 특히 AI 에이전트와 개발자 문서 작업을 결합하려는 팀에는 매력적입니다. 다만 일반 사무용 위키로 도입하기보다는, Git과 Markdown을 이해하는 개발팀이나 기술 문서 중심 조직에서 먼저 검증하는 것이 적절합니다.
