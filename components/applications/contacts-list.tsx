import { Contact } from "@prisma/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function ContactsList({ contacts }: { contacts: Contact[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Contacts</CardTitle>
      </CardHeader>
      <CardContent>
        {contacts.length === 0 ? (
          <p className="text-sm text-slate-500">No contacts saved yet.</p>
        ) : (
          <ul className="space-y-4">
            {contacts.map((contact) => (
              <li key={contact.id} className="rounded-lg border border-slate-200 p-3">
                <p className="font-medium text-slate-900">{contact.name}</p>
                <p className="text-sm text-slate-600">{contact.contactType.replaceAll("_", " ")}</p>
                {contact.title ? <p className="text-sm text-slate-600">{contact.title}</p> : null}
                {contact.linkedinUrl ? (
                  <a href={contact.linkedinUrl} target="_blank" className="text-sm text-blue-600 underline" rel="noreferrer">
                    LinkedIn
                  </a>
                ) : null}
                {contact.email ? <p className="text-sm text-slate-600">{contact.email}</p> : null}
                {contact.notes ? <p className="mt-1 text-sm text-slate-600">{contact.notes}</p> : null}
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
