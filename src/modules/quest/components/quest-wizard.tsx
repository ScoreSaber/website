'use client';

import { useState } from 'react';

import { getRouteApi } from '@tanstack/react-router';
import { ArrowLeft, ArrowRight, CheckCircle2 } from 'lucide-react';
import { useTranslations } from 'use-intl';

import { StepDownload } from './step-download';
import { StepInstall } from './step-install';
import { StepSignIn } from './step-sign-in';
import { StepWelcome } from './step-welcome';

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';

import { useAuth } from '@/modules/auth';
import type { QuestRelease } from '@/modules/quest/lib/releases';
import { Icons } from '@/shared/components/icons';
import { cn } from '@/shared/format/helpers';

export type QuestStep = 1 | 2 | 3 | 4;

const QUEST_STEPS: { step: QuestStep; titleKey: 'quest.step.1.title' | 'quest.step.2.title' | 'quest.step.3.title' | 'quest.step.4.title' }[] = [
   { step: 1, titleKey: 'quest.step.1.title' },
   { step: 2, titleKey: 'quest.step.2.title' },
   { step: 3, titleKey: 'quest.step.3.title' },
   { step: 4, titleKey: 'quest.step.4.title' }
];

const questRoute = getRouteApi('/quest');
const supportRoute = getRouteApi('/support');

export function clampQuestStep(step: number): QuestStep {
   if (step <= 1) return 1;
   if (step === 2) return 2;
   if (step === 3) return 3;
   return 4;
}

export function QuestWizard({ step, releases, loadError }: { step: QuestStep; releases: QuestRelease[]; loadError: string | null }) {
   const t = useTranslations();
   const { user } = useAuth();
   const [showPrereleases, setShowPrereleases] = useState(false);

   const previousStep = step > 1 ? clampQuestStep(step - 1) : null;
   const nextStep = step < QUEST_STEPS.length ? clampQuestStep(step + 1) : null;
   const canAdvance = step !== 2 || Boolean(user);

   const hasPrereleases = releases.some((r) => r.prerelease);
   const visibleReleases = showPrereleases ? releases : releases.filter((r) => !r.prerelease);

   return (
      <div className="flex flex-col gap-6">
         <div className="flex flex-col gap-4">
            <div className="flex items-baseline justify-between gap-3">
               <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">{t(QUEST_STEPS[step - 1].titleKey)}</h1>
               <span className="text-muted-foreground text-xs whitespace-nowrap tabular-nums">
                  {t('quest.progress', { current: step, total: QUEST_STEPS.length })}
               </span>
            </div>
            <Stepper currentStep={step} />
         </div>

         <Separator variant="gradient" />

         <div>
            {loadError && step === 3 ? (
               <Alert variant="destructive" className="mb-4">
                  <AlertTitle>{t('quest.error.releasesUnavailableTitle')}</AlertTitle>
                  <AlertDescription>{t('quest.error.releasesUnavailableDescription')}</AlertDescription>
               </Alert>
            ) : null}

            {step === 1 ? <StepWelcome /> : null}
            {step === 2 ? <StepSignIn /> : null}
            {step === 3 ? (
               <StepDownload
                  releases={visibleReleases}
                  hasPrereleases={hasPrereleases}
                  showPrereleases={showPrereleases}
                  onTogglePrereleases={setShowPrereleases}
               />
            ) : null}
            {step === 4 ? <StepInstall /> : null}
         </div>

         <Separator variant="gradient" />

         <div className="flex items-center justify-between">
            {previousStep === null ? (
               <Button variant="secondary" disabled>
                  <ArrowLeft className="size-4" />
                  {t('quest.action.previous')}
               </Button>
            ) : (
               <Button
                  variant="secondary"
                  nativeButton={false}
                  render={<questRoute.Link search={{ step: previousStep > 1 ? previousStep : undefined }} resetScroll={false} />}
               >
                  <ArrowLeft className="size-4" />
                  {t('quest.action.previous')}
               </Button>
            )}
            {nextStep === null ? null : !canAdvance ? (
               <Button disabled>
                  {t('quest.action.next')}
                  <ArrowRight className="size-4" />
               </Button>
            ) : (
               <Button nativeButton={false} render={<questRoute.Link search={{ step: nextStep }} resetScroll={false} />}>
                  {t('quest.action.next')}
                  <ArrowRight className="size-4" />
               </Button>
            )}
         </div>

         <WizardFooter />
      </div>
   );
}

function Stepper({ currentStep }: { currentStep: QuestStep }) {
   const t = useTranslations();

   return (
      <ol className="flex items-center gap-2">
         {QUEST_STEPS.map(({ step: stepIndex, titleKey }, i) => {
            const isComplete = stepIndex < currentStep;
            const isCurrent = stepIndex === currentStep;
            return (
               <li key={stepIndex} className="flex flex-1 items-center gap-2 last:flex-none">
                  <div
                     aria-current={isCurrent ? 'step' : undefined}
                     className={cn(
                        'flex size-7 shrink-0 items-center justify-center rounded-full border text-xs font-medium transition-colors',
                        isComplete && 'border-primary bg-primary text-primary-foreground',
                        isCurrent && 'border-primary text-primary',
                        !isComplete && !isCurrent && 'border-border text-muted-foreground'
                     )}
                  >
                     {isComplete ? <CheckCircle2 className="size-4" /> : stepIndex}
                     <span className="sr-only">{t(titleKey)}</span>
                  </div>
                  {i < QUEST_STEPS.length - 1 ? (
                     <div className={cn('bg-border h-px flex-1 transition-colors', stepIndex < currentStep && 'bg-primary')} />
                  ) : null}
               </li>
            );
         })}
      </ol>
   );
}

function WizardFooter() {
   const t = useTranslations();

   return (
      <div className="text-muted-foreground flex flex-col items-center gap-2 pt-4 text-center text-xs">
         <p>{t('quest.footer.patreonPerks')}</p>
         <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
            <supportRoute.Link className="text-foreground hover:text-primary inline-flex items-center gap-2 font-medium transition-colors">
               <Icons.patreon className="size-3.5 fill-current" aria-hidden />
               {t('quest.footer.patreon')}
            </supportRoute.Link>
            <a
               href="https://github.com/ScoreSaber/quest-mod"
               target="_blank"
               rel="external noreferrer"
               className="text-foreground hover:text-primary inline-flex items-center gap-2 font-medium transition-colors"
            >
               <Icons.github className="size-3.5 fill-current" aria-hidden />
               {t('quest.footer.sourceCode')}
            </a>
         </div>
      </div>
   );
}
