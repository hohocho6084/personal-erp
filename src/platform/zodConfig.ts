import { z } from 'zod';

// 운영 CSP(default-src 'self')에는 unsafe-eval 이 없다. zod v4 JIT(new Function) 탐지가
// CSP 위반으로 보고되므로 JIT 를 끈다(BUG-REG-03). CSP 는 완화하지 않는다.
z.config({ jitless: true });
