import type { Metadata } from "next";
import { ArrowLeft, ArrowRight, CalendarDays, Clock3 } from "lucide-react";
import { notFound } from "next/navigation";
import Image from "next/image";
import { BlogCard } from "@/components/site/blog-card";
import { ArticleShare } from "@/components/site/article-share";
import { ButtonLink } from "@/components/site/button-link";
import { Breadcrumbs } from "@/components/site/breadcrumbs";
import { BrandImage } from "@/components/site/logo";
import { RouteLink } from "@/components/site/route-link";
import { blogPosts, getPost } from "@/lib/blog-data";
import { siteConfig } from "@/lib/site-config";

export function generateStaticParams() { return blogPosts.map((post) => ({ slug: post.slug })); }
function ArticleSections({ content }: { content: (typeof blogPosts)[number]["content"] }) {
  return content.map((section, index) => <section key={index}>
    {section.heading && (section.level === 3 ? <h3>{section.heading}</h3> : <h2>{section.heading}</h2>)}
    {section.paragraphs?.map(paragraph => <p key={paragraph}>{paragraph}</p>)}
    {section.bullets && <ul>{section.bullets.map(item => <li key={item}>{item}</li>)}</ul>}
    {section.numbered && <ol>{section.numbered.map(item => <li key={item}>{item}</li>)}</ol>}
    {section.table && <div className="article-table-scroll"><table><thead><tr>{section.table.headers.map(heading => <th key={heading} scope="col">{heading}</th>)}</tr></thead><tbody>{section.table.rows.map(row => <tr key={row[0]}>{row.map((cell, cellIndex) => <td key={cellIndex}>{cell}</td>)}</tr>)}</tbody></table></div>}
    {section.after?.map(paragraph => <p key={paragraph}>{paragraph}</p>)}
    {section.links && <div className="article-resources"><p>Useful resources</p><ul>{section.links.map(link => <li key={link.href}><RouteLink href={link.href}>{link.label}</RouteLink></li>)}</ul></div>}
  </section>);
}
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> { const { slug } = await params; const post=getPost(slug); if(!post)return{}; return { title: post.seoTitle ? { absolute: post.seoTitle } : post.title, description: post.seoDescription ?? post.excerpt, alternates:{canonical:post.canonicalUrl ?? `/blog/${slug}`}, openGraph:{type:"article",title:post.seoTitle ?? post.title,description:post.seoDescription ?? post.excerpt,publishedTime:post.date,modifiedTime:post.modifiedDate,images:post.image?[{url:post.image,alt:post.imageAlt}]:undefined}, twitter:post.image?{card:"summary_large_image",images:[post.image]}:undefined }; }

export default async function ArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug }=await params; const post=getPost(slug); if(!post)notFound(); const related=blogPosts.filter((p)=>p.slug!==post.slug).slice(0,2);
  const logoUrl=`${siteConfig.websiteUrl}${siteConfig.logoPath}`; const articleUrl=post.canonicalUrl ?? `${siteConfig.websiteUrl}/blog/${post.slug}`; const authorName=post.author ?? siteConfig.personName; const schema={"@context":"https://schema.org","@type":"BlogPosting",headline:post.title,description:post.seoDescription ?? post.excerpt,datePublished:post.date,...(post.modifiedDate?{dateModified:post.modifiedDate}:{}),...(post.image?{image:`${siteConfig.websiteUrl}${post.image}`}:{}),author:{"@type":"Person",name:authorName,url:`${siteConfig.websiteUrl}/about`},publisher:{"@type":"Organization",name:siteConfig.brandName,logo:{"@type":"ImageObject",url:logoUrl}},mainEntityOfPage:articleUrl};
  return <><article><header className="article-hero"><div className="container article-header-inner"><Breadcrumbs current={post.title} parent={{label:"Blog",href:"/blog"}}/><p className="eyebrow eyebrow-light"><span />{post.category}</p><h1>{post.title}</h1><p className="article-deck">{post.excerpt}</p><div className="article-byline"><div className="author-avatar"><BrandImage className="author-brand-image" sizes="88px" /></div><div><strong>{authorName}</strong><span>{siteConfig.professionalTitle}</span></div><p><CalendarDays size={16}/>{post.displayDate}</p><p><Clock3 size={16}/>{post.readingTime}</p></div></div></header>{post.image && <div className="article-cover container"><Image src={post.image} alt={post.imageAlt ?? post.title} width={1600} height={837} sizes="(max-width: 1100px) 100vw, 1100px" quality={90} /></div>}<div className="article-layout container"><ArticleShare url={articleUrl}/><div className="article-body"><ArticleSections content={post.content} /><div className="article-cta"><span>Your free marketing consultation</span><h2>Stop guessing what might work.</h2><p>Let’s identify your strongest opportunities and create a practical Digital Marketing Plan for your business.</p><ButtonLink href={post.ctaUrl ?? siteConfig.consultationUrl} variant="light">Book a Free Consultation Call</ButtonLink></div><div className="article-author"><div className="author-avatar author-avatar-large"><BrandImage className="author-brand-image" sizes="118px" /></div><div><span>Written by</span><h2>{authorName}</h2><p>AI Marketing Expert helping small and medium businesses attract customers, generate quality leads, and grow with smarter marketing.</p></div></div><RouteLink className="back-link" href="/blog"><ArrowLeft size={17}/> Back to all articles</RouteLink></div></div><script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(schema)}}/></article><section className="section related-posts"><div className="container"><div className="related-title"><div><p className="eyebrow"><span/>Keep exploring</p><h2>Related articles</h2></div><RouteLink href="/blog">Explore all articles <ArrowRight size={17}/></RouteLink></div><div className="blog-grid blog-grid-two">{related.map((item,index)=><BlogCard key={item.slug} post={item} index={index+1}/>)}</div></div></section></>;
}
