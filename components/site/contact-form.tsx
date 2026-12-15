"use client";

import { AlertCircle, CheckCircle2, Loader2, Send } from "lucide-react";
import { type FormEvent, useEffect, useRef, useState } from "react";
import { RouteLink } from "@/components/site/route-link";
import { siteConfig } from "@/lib/site-config";

type Status = { type: "idle"|"loading"|"success"|"error"; message?: string };
const initial={name:"",email:"",phone:"",company:"",website:"",need:"",message:"",companyFax:""};
const submissionTimeoutMs = 8000;

export function ContactForm(){
  const [form,setForm]=useState(initial); const [status,setStatus]=useState<Status>({type:"idle"}); const [errors,setErrors]=useState<Record<string,string>>({});
  const submitting = useRef(false);
  const lastAttempt = useRef<{ form: typeof initial; id: string } | null>(null);
  useEffect(()=>{if(window.location.hash!=="#contact-form")return; const scroll=()=>document.getElementById("contact-form")?.scrollIntoView({block:"start"}); const frame=window.requestAnimationFrame(scroll); const timer=window.setTimeout(scroll,180); return()=>{window.cancelAnimationFrame(frame);window.clearTimeout(timer);};},[]);
  function update(name:string,value:string){setForm((p)=>({...p,[name]:value})); if(errors[name])setErrors((p)=>({...p,[name]:""}));}
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;

    const next: Record<string, string> = {};
    const email = form.email.trim();
    if (form.name.trim().length < 2) next.name = "Please enter your name.";
    if (!/^\S+@\S+\.\S+$/.test(email)) next.email = "Enter a valid email address.";
    if (!form.phone.trim()) next.phone = "Please enter your WhatsApp number.";
    if (!form.company.trim()) next.company = "Please enter your business name.";
    if (!form.need) next.need = "Choose an area you need help with.";
    if (form.message.trim().length < 20) next.message = "Please share at least 20 characters so I can prepare.";
    setErrors(next);
    if (Object.keys(next).length) {
      setStatus({ type: "error", message: "Please review the highlighted fields." });
      return;
    }

    submitting.current = true;
    setStatus({ type: "loading" });
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), submissionTimeoutMs);

    try {
      if (lastAttempt.current?.form !== form) {
        lastAttempt.current = { form, id: crypto.randomUUID() };
      }
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        signal: controller.signal,
        body: JSON.stringify({ ...form, requestId: lastAttempt.current.id }),
      });
      const data: { accepted?: boolean; reference?: string; message?: string; errors?: Record<string, string[]> } | null =
        await response.json();
      if (response.status === 400 || response.status === 429) {
        if (data?.errors) {
          setErrors(Object.fromEntries(Object.entries(data.errors).map(([key, messages]) => [key, messages[0]])));
        }
        setStatus({ type: "error", message: data?.message || "Please review the form and try again." });
        return;
      }
      if (response.status !== 202 || data?.accepted !== true || !data.reference) {
        throw new Error("Submission was not confirmed");
      }
      lastAttempt.current = null;
      setForm(current => current === form ? initial : current);
      setStatus({ type: "success" });
    } catch {
      setStatus({
        type: "error",
        message: "We couldn't confirm your submission right now. Your entries are still here. Please try again.",
      });
    } finally {
      window.clearTimeout(timer);
      submitting.current = false;
    }
  }
  const field=(name:keyof typeof initial,label:string,required=false,type="text",placeholder="")=><label><span>{label}{required&&<i aria-hidden="true"> *</i>}</span><input type={type} name={name} value={form[name]} onChange={(e)=>update(name,e.target.value)} placeholder={placeholder} aria-invalid={!!errors[name]} aria-describedby={errors[name]?`${name}-error`:undefined} required={required}/>{errors[name]&&<small id={`${name}-error`} className="field-error"><AlertCircle size={14}/>{errors[name]}</small>}</label>;
  return <form id="contact-form" className="contact-form" action={`https://formsubmit.co/${siteConfig.email}`} method="POST" target="formsubmit-target" onSubmit={submit} noValidate><input type="hidden" name="_subject" value="New Digital Rajen website enquiry"/><input type="hidden" name="_template" value="table"/><input type="hidden" name="_next" value={`${siteConfig.websiteUrl}/contact?sent=1#contact-form`}/><iframe className="formsubmit-target" name="formsubmit-target" title="Form submission response" aria-hidden="true" tabIndex={-1}/><div className="form-heading"><span>Tell me about your business</span><h2>Book your free consultation.</h2><p>Share your goals and current challenges so I can prepare for a useful conversation.</p></div><div className="form-row">{field("name","Name",true,"text","Your name")}{field("email","Email",true,"email","you@business.com")}</div><div className="form-row">{field("phone","WhatsApp Number",true,"tel","Your WhatsApp number")}{field("company","Company / Business Name",true,"text","Your business")}</div>{field("website","Website (optional)",false,"url","https://yourwebsite.com")}<label><span>What do you need help with?<i aria-hidden="true"> *</i></span><select name="need" value={form.need} onChange={(e)=>update("need",e.target.value)} aria-invalid={!!errors.need} required><option value="">Choose an option</option><option>AI Marketing Strategy</option><option>Digital Marketing Strategy</option><option>Lead Generation</option><option>SEO & Online Visibility</option><option>Content Marketing</option><option>Marketing Automation</option><option>Not sure yet</option></select>{errors.need&&<small className="field-error"><AlertCircle size={14}/>{errors.need}</small>}</label><label><span>Message<i aria-hidden="true"> *</i></span><textarea name="message" rows={6} value={form.message} onChange={(e)=>update("message",e.target.value)} placeholder="What are your goals, marketing challenges, and growth priorities?" aria-invalid={!!errors.message} required/>{errors.message&&<small className="field-error"><AlertCircle size={14}/>{errors.message}</small>}</label><label className="hp-field" aria-hidden="true">Company fax<input name="companyFax" tabIndex={-1} autoComplete="off" value={form.companyFax} onChange={(e)=>update("companyFax",e.target.value)}/></label>{status.type === "success" && <div className="form-status success">
      <CheckCircle2 aria-hidden="true" />
      <div>
        <div role="status" aria-live="polite" className="space-y-2">
          <h3 className="text-base font-bold">Thank You! Your Request Has Been Successfully Submitted.</h3>
          <p>Thank you for choosing Digital Rajen.</p>
          <p>We have successfully received your free consultation request.</p>
          <p>We look forward to understanding your business goals and helping you increase sales, generate qualified leads, and grow your revenue through AI-powered digital marketing strategies.</p>
          <p>We will contact you as soon as possible using the contact details you provided.</p>
          <p className="font-bold">Let&apos;s Grow Your Business Together!</p>
        </div>
        <RouteLink href="/" className="button button-secondary mt-3">Back to Home</RouteLink>
      </div>
    </div>}
    {status.type === "error" && <div className="form-status error" role="status" aria-live="polite">
      <AlertCircle aria-hidden="true" />
      <div>
        <span>{status.message}</span>
      </div>
    </div>}
    <button className="button button-primary submit-button" type="submit" disabled={status.type==="loading"}>{status.type==="loading"?<><Loader2 className="spin"/>Sending…</>:<>Book My Free Consultation <Send size={17}/></>}</button><small className="form-disclaimer">Your enquiry is sent securely to <a href={`mailto:${siteConfig.email}`}>{siteConfig.email}</a>. You’ll stay on this website after submitting. Submitting this form does not create a client relationship.</small></form>;
}
