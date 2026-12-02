import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import {
  createStartupWorkspace,
  saveStartupWorkspace,
  StartupApiError,
} from '../../api/startups';
import { useApp } from '../../context/AppContext';

export const OnboardingWizard: React.FC = () => {
  const navigate = useNavigate();
  const { accessToken, currentUser, setCurrentUser } = useApp();
  const [name, setName] = useState('');
  const [legalName, setLegalName] = useState('');
  const [slug, setSlug] = useState('');
  const [country, setCountry] = useState('');
  const [registrationNumber, setRegistrationNumber] = useState('');
  const [sector, setSector] = useState('');
  const [slugEdited, setSlugEdited] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleNameChange = (value: string) => {
    setName(value);
    if (!slugEdited) {
      setSlug(value.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''));
    }
  };

  const handleCreateWorkspace = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!accessToken) {
      setError('Sign in before creating a startup workspace.');
      return;
    }

    setError(null);
    setIsSubmitting(true);
    try {
      const { startup } = await createStartupWorkspace(accessToken, {
        name: name.trim(),
        legalName: legalName.trim(),
        slug: slug.trim(),
        country: country.trim(),
        registrationNumber: registrationNumber.trim() || undefined,
        sector: sector.trim() || undefined,
      });
      saveStartupWorkspace(currentUser.id, startup);
      setCurrentUser({
        ...currentUser,
        organizationId: startup.id,
        organizationName: startup.name,
      });
      navigate('/startup/team');
    } catch (requestError) {
      setError(
        requestError instanceof StartupApiError
          ? requestError.message
          : 'Unable to create the startup workspace. Please try again.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F7F5F0] px-4 py-12">
      <section className="w-full max-w-2xl rounded-xl border border-[#DDD8CC] bg-white p-8 shadow-ledger">
        <Link to="/" className="text-sm font-semibold text-[#16213A]">
          Grant Ledger
        </Link>
        <h1 className="mt-6 font-serif text-3xl text-[#16213A]">Create a startup workspace</h1>
        <p className="mt-2 text-sm text-[#5A6275]">
          Enter your organization details. The workspace will be created on the server.
        </p>

        {!accessToken && (
          <div className="mt-5 rounded-lg border border-[#F0D98A] bg-[#FFF4D6] p-3 text-xs text-[#6D5412]">
            Sign in before creating a workspace.{' '}
            <Link to="/auth/login" className="font-semibold underline">Sign in</Link>
          </div>
        )}
        {error && (
          <div role="alert" className="mt-5 rounded-lg border border-[#F7C6C2] bg-[#FBE6E4] p-3 text-xs text-[#9B1C1C]">
            {error}
          </div>
        )}

        <form onSubmit={handleCreateWorkspace} className="mt-6 grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="workspace-name" className="mb-1 block text-xs font-medium text-[#16213A]">
              Workspace name
            </label>
            <input
              id="workspace-name"
              type="text"
              required
              value={name}
              onChange={(event) => handleNameChange(event.target.value)}
              className="w-full rounded-md border border-[#DDD8CC] px-3 py-2 text-sm focus:border-[#0E6466] focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="workspace-legal-name" className="mb-1 block text-xs font-medium text-[#16213A]">
              Legal name
            </label>
            <input
              id="workspace-legal-name"
              type="text"
              required
              value={legalName}
              onChange={(event) => setLegalName(event.target.value)}
              className="w-full rounded-md border border-[#DDD8CC] px-3 py-2 text-sm focus:border-[#0E6466] focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="workspace-slug" className="mb-1 block text-xs font-medium text-[#16213A]">
              Workspace URL slug
            </label>
            <input
              id="workspace-slug"
              type="text"
              required
              pattern="[a-zA-Z0-9]+(-[a-zA-Z0-9]+)*"
              value={slug}
              onChange={(event) => {
                setSlugEdited(true);
                setSlug(event.target.value);
              }}
              className="w-full rounded-md border border-[#DDD8CC] px-3 py-2 text-sm focus:border-[#0E6466] focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="workspace-country" className="mb-1 block text-xs font-medium text-[#16213A]">
              Country
            </label>
            <input
              id="workspace-country"
              type="text"
              required
              value={country}
              onChange={(event) => setCountry(event.target.value)}
              className="w-full rounded-md border border-[#DDD8CC] px-3 py-2 text-sm focus:border-[#0E6466] focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="workspace-registration" className="mb-1 block text-xs font-medium text-[#16213A]">
              Registration number <span className="font-normal text-[#5A6275]">(optional)</span>
            </label>
            <input
              id="workspace-registration"
              type="text"
              value={registrationNumber}
              onChange={(event) => setRegistrationNumber(event.target.value)}
              className="w-full rounded-md border border-[#DDD8CC] px-3 py-2 text-sm focus:border-[#0E6466] focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="workspace-sector" className="mb-1 block text-xs font-medium text-[#16213A]">
              Sector <span className="font-normal text-[#5A6275]">(optional)</span>
            </label>
            <input
              id="workspace-sector"
              type="text"
              value={sector}
              onChange={(event) => setSector(event.target.value)}
              className="w-full rounded-md border border-[#DDD8CC] px-3 py-2 text-sm focus:border-[#0E6466] focus:outline-none"
            />
          </div>
          <div className="flex justify-end pt-2 sm:col-span-2">
            <button
              type="submit"
              disabled={isSubmitting || !accessToken}
              className="inline-flex items-center gap-2 rounded-md bg-[#0E6466] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#0B4F51] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting ? 'Creating workspace...' : 'Create workspace'}
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </form>
      </section>
    </main>
  );
};
