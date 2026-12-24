import {canonicalUpdatePath} from './insights-model.mjs';
export const origin='https://daniele21.github.io';
export const personId=origin+'/#person', websiteId=origin+'/#website', blogId=origin+'/updates/#blog';
export const url=path=>new URL(path,origin).href;
export const entityId=(path,type='software')=>url(path)+'#'+type;
export function breadcrumbs(items){return {'@context':'https://schema.org','@type':'BreadcrumbList',itemListElement:items.map(([name,path],i)=>({'@type':'ListItem',position:i+1,name,item:url(path)}))}}
export function jsonLd(value){return JSON.stringify(value).replace(/</g,'\\u003c')}
export function articleSchema(d,{image,projects=[],research=[]}={}){
 const canonical=url(canonicalUpdatePath(d));
 return {'@context':'https://schema.org','@type':'BlogPosting','@id':canonical+'#article',url:canonical,headline:d.title,description:d.description,datePublished:d.publishedAt?.toISOString(),dateModified:(d.updatedAt||d.publishedAt)?.toISOString(),inLanguage:d.language,author:{'@id':personId},publisher:{'@id':personId},isPartOf:{'@id':blogId},mainEntityOfPage:canonical,articleSection:d.category,genre:d.contentType||'Article',keywords:d.tags,image:[image],about:[...projects.map(p=>({'@id':entityId(p.href)})),...research.map(p=>({'@id':entityId(p.href,'article')}))],citation:research.map(p=>url(p.href))};
}
