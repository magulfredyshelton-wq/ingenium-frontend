"use client"
import { getFields, getCourses, type Option } from "@/lib/authentication/catalog";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Pill } from "./components/Pills";
import { OnboardingScreen } from "./components/OnBoardingScreen";
import { Landing } from "./components/Landing";
import { companyIcon, getCourseIcon, studentIcon } from "./components/courseIcon";

export default function OnBoarding() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [role, setRole] = useState<"STUDENT" | "COMPANY" | null>(null);
  const [fieldId, setFieldId] = useState<string | null>(null);
  const [courseId, setCourseId] = useState<string | null>(null);
  const [fields, setFields] = useState<Option[]>([]);
  const [course, setCourse] = useState<Option[]>([]);

  useEffect(() => {
    getFields().then(setFields);
  }, [])

  useEffect(() => {
    if (!fieldId) return;
    getCourses(fieldId).then(setCourse);
  }, [fieldId])

  const fieldName = fields.find((f) => f.id === fieldId)?.name

  return (
    <main className="bg-white ">
      {step === 0 && (
        <Landing onStart={() => setStep(1)} />
      )}
      {step === 1 && (
        <OnboardingScreen
          title="Como pretende usar o Ingenium?"
          onNext={() =>
            role === "COMPANY"
              ? router.push("/register?role=COMPANY")
              : setStep(2)
          }
          nextDisabled={!role}
        >
          <Pill
            label="Sou Estudante"
            icon={studentIcon}
            selected={role === "STUDENT"}
            onClick={() => setRole("STUDENT")}
          />
          <Pill
            label="Sou Empresa"
            icon={companyIcon}
            selected={role === "COMPANY"}
            onClick={() => setRole("COMPANY")}
          />
        </OnboardingScreen>
      )}
      {step === 2 && (
        <OnboardingScreen
          title="Qual sua área de formação?"
          onBack={() => setStep(1)}
          onNext={() => setStep(3)}
          nextDisabled={!fieldId}
        >
          {fields.map((f) => (
            <Pill
              key={f.id}
              label={f.name}
              icon={getCourseIcon(f.name)}
              selected={fieldId === f.id}
              onClick={() => {
                setFieldId(f.id)
                setCourseId(null)
              }}
            />
          ))}
        </OnboardingScreen>
      )}
      {step === 3 && (
        <OnboardingScreen
          title={`Qual curso de ${fieldName}?`}
          onBack={() => setStep(2)}
          onNext={() =>
            router.push(`/register?role=${role}&courseId=${courseId}`)
          }
          nextDisabled={!courseId}
        >
          {course.map((c) => (
            <Pill
              key={c.id}
              label={c.name}
              icon={getCourseIcon(c.name)}
              selected={courseId === c.id}
              onClick={() => setCourseId(c.id)}
            />
          ))}
        </OnboardingScreen>
      )}
    </main>
  )
}