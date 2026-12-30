// The cooperative's operational details (2026-12-30), shared by the admin's Add member and Edit member forms.
const RELATIONSHIPS = ['Mother', 'Daughter', 'Sister'];
const ID_TYPES = ['National ID (NIN)', 'International passport', "Driver's licence", "Voter's card"];

export type MemberDetails = { city?: string | null; country?: string | null; street_address?: string | null; nok_name?: string | null; nok_relationship?: string | null; id_type?: string | null; id_number?: string | null; share_units?: number };

export function MemberDetailsFields({ v = {}, unitNaira }: { v?: MemberDetails; unitNaira: string }) {
  return (
    <>
      <div><label className="label" htmlFor="street_address">Street address</label><input id="street_address" name="street_address" className="input" defaultValue={v.street_address || ''} /></div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label className="label" htmlFor="city">City of residence</label><input id="city" name="city" className="input" defaultValue={v.city || ''} /></div>
        <div><label className="label" htmlFor="country">Country of residence</label><input id="country" name="country" className="input" defaultValue={v.country || 'Nigeria'} /></div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label className="label" htmlFor="nok_name">Next of kin's full name</label><input id="nok_name" name="nok_name" className="input" defaultValue={v.nok_name || ''} /></div>
        <div><label className="label" htmlFor="nok_relationship">Relationship</label>
          <select id="nok_relationship" name="nok_relationship" className="input" defaultValue={v.nok_relationship || ''}><option value="">Not given</option>{RELATIONSHIPS.map((r) => <option key={r}>{r}</option>)}</select></div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label className="label" htmlFor="id_type">Means of identification</label>
          <select id="id_type" name="id_type" className="input" defaultValue={v.id_type || ''}><option value="">Not given</option>{ID_TYPES.map((t) => <option key={t}>{t}</option>)}</select></div>
        <div><label className="label" htmlFor="id_number">ID number</label><input id="id_number" name="id_number" className="input" defaultValue={v.id_number || ''} autoComplete="off" /></div>
      </div>
      <div><label className="label" htmlFor="share_units">Share units she wants ({unitNaira} each)</label><input id="share_units" name="share_units" type="number" min={1} max={1000} className="input" defaultValue={v.share_units ?? 1} /></div>
    </>
  );
}
