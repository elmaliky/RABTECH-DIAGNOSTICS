import { useState, type FormEvent } from 'react';
import { CheckCircle2, Clock, Mail, MapPin, MessageCircle, Phone, Send } from 'lucide-react';
import type { SiteSettings } from '../types/models';
import { apiRequest } from '../lib/api';

export function ContactPage({ settings }: { settings: SiteSettings }) {
  const { contact } = settings;
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await apiRequest('/api/public/contact', {
        method: 'POST',
        body: JSON.stringify({ name, email, phone, subject, message }),
      });
      setSent(true);
      setName('');
      setEmail('');
      setPhone('');
      setSubject('');
      setMessage('');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const whatsappDigits = contact.whatsapp.replace(/[^0-9]/g, '');
  const mapUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    contact.mapQuery || contact.address
  )}`;
  const mapEmbedUrl = `https://maps.google.com/maps?q=${encodeURIComponent(
    contact.mapQuery || contact.address
  )}&t=&z=13&ie=UTF8&iwloc=&output=embed`;

  return (
    <div className="animate-settle">
      <section className="bg-[#0B2545] text-white py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-sm text-teal-300 font-medium mb-2">Contact Us</p>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">
            Reach our laboratory reception and research office
          </h1>
          <p className="mt-3 text-slate-300 max-w-2xl">
            Contact us for test preparation guidance, corporate screening inquiries, sample collection scheduling, or research collaborations.
          </p>
        </div>
      </section>

      <section className="py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12">
        {/* Details */}
        <div className="lg:col-span-5 space-y-6">
          <div className="space-y-5">
            <div className="flex items-start gap-3.5 pb-5 border-b border-slate-200">
              <MapPin className="w-5 h-5 text-[#0D9488] shrink-0 mt-0.5" />
              <div>
                <div className="text-xs font-semibold text-slate-500">Laboratory Address</div>
                <div className="text-sm text-slate-900 mt-1">{contact.address}</div>
              </div>
            </div>

            <div className="flex items-start gap-3.5 pb-5 border-b border-slate-200">
              <Phone className="w-5 h-5 text-[#0D9488] shrink-0 mt-0.5" />
              <div>
                <div className="text-xs font-semibold text-slate-500">Telephone Numbers</div>
                <div className="text-sm text-slate-900 mt-1 space-y-1 tabular-nums">
                  {contact.phones.map((p) => (
                    <div key={p}>
                      <a href={`tel:${p.replace(/\s+/g, '')}`} className="hover:text-[#0D9488]">
                        {p}
                      </a>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex items-start gap-3.5 pb-5 border-b border-slate-200">
              <MessageCircle className="w-5 h-5 text-[#0D9488] shrink-0 mt-0.5" />
              <div>
                <div className="text-xs font-semibold text-slate-500">WhatsApp Contact</div>
                <a
                  href={`https://wa.me/${whatsappDigits}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm font-semibold text-[#0D9488] hover:underline mt-1 inline-block tabular-nums"
                >
                  Chat on WhatsApp ({contact.whatsapp})
                </a>
              </div>
            </div>

            <div className="flex items-start gap-3.5 pb-5 border-b border-slate-200">
              <Mail className="w-5 h-5 text-[#0D9488] shrink-0 mt-0.5" />
              <div>
                <div className="text-xs font-semibold text-slate-500">Official Email</div>
                <a
                  href={`mailto:${contact.email}`}
                  className="text-sm text-slate-900 hover:text-[#0D9488] mt-1 inline-block"
                >
                  {contact.email}
                </a>
              </div>
            </div>

            <div className="flex items-start gap-3.5 pb-5 border-b border-slate-200">
              <Clock className="w-5 h-5 text-[#0D9488] shrink-0 mt-0.5" />
              <div>
                <div className="text-xs font-semibold text-slate-500">Opening Hours</div>
                <div className="text-sm text-slate-900 mt-1 leading-relaxed">
                  {contact.openingHours}
                </div>
              </div>
            </div>

            <div>
              <div className="text-xs font-semibold text-slate-500 mb-2">Social Channels</div>
              <div className="flex flex-wrap gap-4 text-sm font-medium text-[#0B2545]">
                <a href={contact.socialLinks.facebook} target="_blank" rel="noopener noreferrer" className="hover:text-[#0D9488]">Facebook</a>
                <a href={contact.socialLinks.instagram} target="_blank" rel="noopener noreferrer" className="hover:text-[#0D9488]">Instagram</a>
                <a href={contact.socialLinks.linkedin} target="_blank" rel="noopener noreferrer" className="hover:text-[#0D9488]">LinkedIn</a>
                <a href={contact.socialLinks.x} target="_blank" rel="noopener noreferrer" className="hover:text-[#0D9488]">X</a>
              </div>
            </div>
          </div>
        </div>

        {/* Contact Form */}
        <div className="lg:col-span-7">
          <div className="p-6 sm:p-8 rounded-lg border border-slate-200 bg-[#FBFDFE]">
            <h2 className="text-2xl font-bold text-[#0B2545]">Send an Inquiry</h2>
            <p className="text-sm text-slate-600 mt-1.5">
              Our reception desk responds during laboratory operating hours. Do not submit sensitive medical reports through this public form.
            </p>

            {sent ? (
              <div className="mt-6 p-6 bg-teal-50 border border-teal-200 rounded-lg text-sm text-teal-900 flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-[#0D9488] shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold">Message received</div>
                  <p className="mt-1">
                    Thank you for contacting {settings.businessName}. Our team will follow up using the contact details provided.
                  </p>
                  <button
                    type="button"
                    onClick={() => setSent(false)}
                    className="mt-3 text-xs font-semibold text-[#0D9488] hover:underline"
                  >
                    Send another message
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                {error && (
                  <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-sm rounded-md">
                    {error}
                  </div>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">Full Name</label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">Email Address</label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">Phone Number</label>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">Subject</label>
                    <input
                      type="text"
                      required
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Message</label>
                  <textarea
                    required
                    rows={5}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-semibold text-white bg-[#0B2545] hover:bg-[#0F3057] disabled:opacity-60 rounded-md transition-colors"
                >
                  <Send className="w-4 h-4" />
                  {submitting ? 'Sending...' : 'Send Message'}
                </button>
              </form>
            )}
          </div>
        </div>
      </section>

      {/* Google Maps Location */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-20">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-[#0B2545]">Location Map</h2>
          <a
            href={mapUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm font-semibold text-[#0D9488] hover:underline"
          >
            Open in Google Maps →
          </a>
        </div>
        <div className="w-full h-[360px] rounded-lg overflow-hidden border border-slate-200 bg-slate-100">
          <iframe
            title="Rabtech Diagnostics and Research Centre Map"
            src={mapEmbedUrl}
            className="w-full h-full border-0"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
        </div>
      </section>
    </div>
  );
}
