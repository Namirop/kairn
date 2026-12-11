"use client";

import * as React from "react";
import { Dialog as DialogPrimitive } from "radix-ui";
import { X } from "lucide-react";
import { useTranslations } from "next-intl";

import { cn } from "@/lib/fusion-des-classes";

/**
 * Dialogue retokenisé. Voile de pierre plutôt que noir pur, angles taillés,
 * aucune ombre portée : le panneau se détache par le contraste de surface.
 */

const Dialog = DialogPrimitive.Root;
const DialogTrigger = DialogPrimitive.Trigger;

function DialogOverlay({
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Overlay>) {
  return (
    <DialogPrimitive.Overlay
      data-slot="dialog-overlay"
      className={cn(
        "data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0 fixed inset-0 z-50 bg-stone-900/45 backdrop-blur-[2px]",
        className,
      )}
      {...props}
    />
  );
}

function DialogContent({
  className,
  children,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Content>) {
  const t = useTranslations("tableau.commun");

  return (
    <DialogPrimitive.Portal>
      <DialogOverlay />
      <DialogPrimitive.Content
        data-slot="dialog-content"
        className={cn(
          // La feuille et son ombre haute, comme les cartes de l'application :
          // la fenêtre est rendue hors de la coquille, où « papier » reste le
          // bleu ciel de la page publique.
          "gap-pas-4 p-pas-6 md:p-pas-8 rounded-feuille bg-surface-feuille fixed top-1/2 left-1/2 z-50 grid w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 shadow-(--profondeur-carte-haute) outline-none",
          // Garde-fou : une fenêtre plus haute que l'écran défile en elle-même,
          // sinon centrée elle serait coupée en bas, là où est le bouton qui
          // valide. Le contenu doit quand même tenir sans défiler.
          "max-h-[calc(100dvh-2rem)] overflow-y-auto",
          "data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0",
          className,
        )}
        {...props}
      >
        {children}
        <DialogPrimitive.Close
          className="top-pas-4 right-pas-4 rounded-galet absolute inline-flex size-9 items-center justify-center bg-stone-900/6 text-stone-600 transition-colors hover:bg-stone-900/11 hover:text-stone-900"
          aria-label={t("fermer")}
        >
          <X className="size-4" />
        </DialogPrimitive.Close>
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
}

function DialogHeader({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("gap-pas-2 pr-pas-8 flex flex-col", className)} {...props} />;
}

function DialogFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={cn("gap-pas-2 flex flex-col-reverse sm:flex-row sm:justify-end", className)}
      {...props}
    />
  );
}

function DialogTitle({ className, ...props }: React.ComponentProps<typeof DialogPrimitive.Title>) {
  return (
    <DialogPrimitive.Title
      className={cn("text-h2-app leading-tight font-bold", className)}
      {...props}
    />
  );
}

function DialogDescription({
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Description>) {
  return (
    <DialogPrimitive.Description
      className={cn("text-petit text-stone-500", className)}
      {...props}
    />
  );
}

export {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
};
