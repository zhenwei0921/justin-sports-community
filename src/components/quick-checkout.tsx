import { EventAutoCover } from '@/components/event-cover';
import { Link } from '@tanstack/react-router';
import { useState } from 'react';
import { CheckCircle2, Minus, Plus, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { checkoutTotal, usePhaseTwoText, type Offer } from '@/lib/phase-two';
import { findMerchant, sportName } from '@/lib/catalog';

export function QuickCheckout({ offer, onClose }: { offer: Offer | null; onClose: () => void }) {
  return <Dialog open={!!offer} onOpenChange={open => { if (!open) onClose(); }}><DialogContent className="phase-dialog">{offer && <CheckoutBody key={offer.id} offer={offer} onClose={onClose} />}</DialogContent></Dialog>;
}
function CheckoutBody({ offer, onClose }: { offer: Offer; onClose: () => void }) {
  const t = usePhaseTwoText();
  const [step, setStep] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const merchant = findMerchant(offer.merchantId);
  const single = offer.kind !== 'product';
  return <>
    <p className="section-label">{t('Test checkout')} · {step + 1}/3</p>
    <DialogTitle className="offer-title">{step === 2 ? t('Test order complete') : t(offer.title)}</DialogTitle>
    <DialogDescription>{t('Sample prices · No real payments')}</DialogDescription>
    {step === 2 ? <div className="checkout-success"><CheckCircle2 size={40} /><p>{t('No payment taken. No booking or VIP membership activated.')}</p><Button onClick={onClose}>{t('Done')}</Button></div> : <>
      {step === 0 && <>{offer.image && <img className="checkout-photo" src={offer.image} alt={t(offer.title)} />}<p className="text-muted-foreground">{t(offer.description)}</p>{offer.date && <p>{offer.date} · {offer.place}</p>}{offer.spots !== undefined && <p>{offer.spots} {t('places')}</p>}</>}
      {merchant && <p className="section-label">{merchant.name}</p>}
      <div className="checkout-total"><span>{t('Quantity')}</span><div className="quantity-controls"><Button variant="outline" size="icon" aria-label={t('Minus')} disabled={single || quantity === 1} onClick={() => setQuantity(q => q - 1)}><Minus /></Button><output>{quantity}</output><Button variant="outline" size="icon" aria-label={t('Plus')} disabled={single} onClick={() => setQuantity(q => q + 1)}><Plus /></Button></div></div>
      <div className="checkout-total"><span>{t('Total')}</span><strong>RM {checkoutTotal(offer.price, quantity).toFixed(2)}</strong></div>
      {step === 0 ? <Button variant="sport" onClick={() => setStep(1)}>{t('Continue')}<ArrowRight /></Button> : <form className="phase-form" onSubmit={e => { e.preventDefault(); setStep(2); }}><h3>{t('Order review')}</h3><label>{t('Name')}<Input required value={name} maxLength={80} onChange={e => setName(e.target.value)} autoComplete="name" /></label><label>{t('Email')}<Input type="email" required value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" /></label><div className="phase-actions"><Button variant="outline" type="button" onClick={() => setStep(0)}>{t('Back')}</Button><Button type="submit">{t('Confirm test order')}</Button></div></form>}
    </>}
  </>;
}

export function OfferCard({ offer, onSelect, detailLink = false }: { offer: Offer; onSelect: (offer: Offer) => void; detailLink?: boolean }) {
  const t = usePhaseTwoText();
  return <article className="program-item offer-item">{offer.image ? <img className="program-photo" src={offer.image} alt={t(offer.title)} loading="lazy" /> : <EventAutoCover title={t(offer.title)} sport={findMerchant(offer.merchantId)?.sport ?? 'badminton'} label={sportName(findMerchant(offer.merchantId)?.sport ?? '')} />}<span className="section-label">{t(offer.kind === 'membership' ? 'Membership' : offer.kind === 'product' ? 'Products' : 'Sessions & packages')}</span><h3>{t(offer.title)}</h3><p>{t(offer.description)}</p><div className="offer-bottom"><strong>{offer.price ? `RM ${offer.price}` : t('Free')}</strong>{detailLink ? <Link to="/store/$productId" params={{ productId: offer.id }} className="inline-flex items-center gap-2 rounded-md border px-4 py-2 text-sm font-medium hover:bg-accent">View Details<ArrowRight size={16}/></Link> : <Button variant="outline" onClick={() => onSelect(offer)}>{t(offer.kind === 'product' ? 'Buy now' : 'View details')}<ArrowRight /></Button>}</div></article>;
}