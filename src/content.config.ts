import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { categories, contentTypes, defaultContentType, hasRequiredRelations, projectLinks, researchLinks } from './lib/insights-model.mjs';
import {validResearchEdition} from './lib/research-editorial.mjs';
import { existsSync } from 'node:fs';
const path = z.string().regex(/^\/(images|evidence)\/[a-zA-Z0-9._/-]+$/).refine(p=>!p.includes('..') && existsSync('public'+p),'Missing or unsafe local media');
const insights=defineCollection({
 loader:glob({base:'./src/content/insights',pattern:'**/*.md',generateId:({entry})=>entry.replace(/\.md$/,'')}),
 schema:z.object({
  title:z.string().min(1), slug:z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  description:z.string().min(1), category:z.enum(categories), contentType:z.enum(contentTypes).default(defaultContentType), language:z.enum(['en','it']).default('it'),
  publishedAt:z.coerce.date().optional(), updatedAt:z.coerce.date().optional(),
  draft:z.boolean().default(true), demo:z.boolean().default(false), localPreview:z.boolean().default(false), featured:z.boolean().default(false),
  tags:z.array(z.string()).default([]), summary:z.string().optional(), cover:path.optional(), coverAlt:z.string().min(1).optional(), socialImage:path.refine(p=>p.endsWith('.png'),'Use PNG social card').optional(),
  relatedProjects:z.array(z.string().refine(x=>Object.hasOwn(projectLinks,x),'Unknown project')).default([]),
  relatedResearch:z.array(z.string().refine(x=>Object.hasOwn(researchLinks,x),'Unknown research')).default([]),
  canonicalResearch:z.string().optional(),researchSections:z.array(z.object({id:z.string(),heading:z.string().min(1),paragraphs:z.array(z.union([z.string().min(1),z.object({kind:z.enum(['paragraph','quote']),runs:z.array(z.object({text:z.string(),bold:z.boolean().optional(),italic:z.boolean().optional()})).min(1)})]))})).optional(),
  externalUrl:z.url().refine(x=>x.startsWith('https://')).optional()
 }).refine(d=>d.draft||!!d.publishedAt,'Published entries require a date')
 .refine(d=>!d.cover||!!d.coverAlt,'Cover requires alternative text')
 .refine(d=>!d.localPreview||d.draft&&d.demo,'Local preview must be draft/demo')
 .refine(validResearchEdition,'Invalid canonical research edition or evidence blocks')
 .refine(hasRequiredRelations,'Project/research updates require their corresponding related entity')
 .refine(d=>!d.updatedAt||!d.publishedAt||d.updatedAt>=d.publishedAt,'Invalid update date')
});
export const collections={insights};
