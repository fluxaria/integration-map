import { describe, expect, it } from 'bun:test';
import {
    architectureContentSchema,
    emptyArchitectureContent,
} from '@/modules/versions/domain/architecture-content';
import sample from '../fixtures/architecture.sample.json';

describe('architectureContentSchema', () => {
    it('accepts the sample map as is', () => {
        expect(architectureContentSchema.safeParse(sample).success).toBe(true);
    });

    it('accepts the default empty content', () => {
        const content = emptyArchitectureContent({ company: 'X' });
        expect(architectureContentSchema.safeParse(content).success).toBe(true);
    });

    it('rejects an unknown owner on a system', () => {
        const content = emptyArchitectureContent({ company: 'X' });
        content.systems.push({
            id: 'erp',
            name: 'ERP',
            domain: 'ERP',
            type: 'saas',
            owner: 'nobody',
        });
        const result = architectureContentSchema.safeParse(content);
        expect(result.success).toBe(false);
        expect(result.error?.issues[0]?.path).toEqual(['systems', 0, 'owner']);
    });

    it('rejects a date that is not YYYY-MM-DD', () => {
        const content = emptyArchitectureContent({ company: 'X' });
        content.meta.date = '12/10/2026';
        expect(architectureContentSchema.safeParse(content).success).toBe(
            false,
        );
    });

    it('rejects ids that are not kebab-case', () => {
        const content = emptyArchitectureContent({ company: 'X' });
        content.owners.push({ id: 'Juan García', name: 'Juan' });
        expect(architectureContentSchema.safeParse(content).success).toBe(
            false,
        );
    });
});
