import { IconArrowLeft, IconArrowRight } from "@tabler/icons-react";

type ScreenProps = {
  title: string;
  children: React.ReactNode;
  onBack?: () => void; // sem onBack, não mostra a seta
  onNext?: () => void; // sem onNext, não mostra o botão Próximo
  nextDisabled?: boolean;
};

export function OnboardingScreen({
  title,
  children,
  onBack,
  onNext,
  nextDisabled,
}: ScreenProps) {
  return (
    <section className="relative flex min-h-screen flex-col overflow-hidden bg-white px-6 pt-[32dvh] pb-8 md:px-24 md:pt-60">
      <div
        aria-hidden
        className="hidden md:block absolute -left-24 -top-24 h-72 w-72 rounded-full bg-[linear-gradient(to_bottom,#0F1633_25%,#6F7BC8_65%,#fff_100%)] md:-left-[226px] md:-top-[124px] md:h-[539px] md:w-[539px]"
      />
      <div
        aria-hidden
        className="hiddent md:block absolute -right-20 -top-16 h-56 w-56 rounded-full bg-[linear-gradient(to_bottom,#9AA3E0,#fff)] md:-right-[180px] md:-top-[175px] md:h-80 md:w-80"
      />

      <h1 className="relative z-10 text-3xl font-bold leading-tight text-navy md:text-5xl">
        {title}
      </h1>

      <div className="relative z-10 mt-8 flex flex-wrap gap-3">{children}</div>

      <footer className="relative z-10 mt-auto flex items-center justify-between pt-8">
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            aria-label="Voltar"
            className="grid h-11 w-11 place-items-center rounded-full border border-primary text-white bg-primary transition-all duration-500"
          >
            <IconArrowLeft size={20} />
          </button>
        )}

        {onNext && (
          <button
            type="button"
            onClick={onNext}
            disabled={nextDisabled}
            aria-label="Próximo"
            className="ml-auto flex items-center gap-2 rounded-full bg-primary transition-all duration-500 px-6 py-3 text-sm font-semibold text-white disabled:opacity-0"
          >
            Próximo
            <IconArrowRight size={20} />
          </button>
        )}
      </footer>
    </section>
  );
}