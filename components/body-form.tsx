import { ACTIVITY_LEVELS, type Sex } from "../lib/nutrition";
import { ChoiceList, NumberField, Segmented, splitLabel } from "./tool-ui";

// Shared "your body" form of the calorie, deficit and macro calculators:
// sex, age, weight, height and activity level - one look, one behaviour.
export default function BodyForm({
  sex,
  setSex,
  age,
  setAge,
  weight,
  setWeight,
  height,
  setHeight,
  activity,
  setActivity,
  children,
}: {
  sex: Sex;
  setSex: (s: Sex) => void;
  age: string;
  setAge: (v: string) => void;
  weight: string;
  setWeight: (v: string) => void;
  height: string;
  setHeight: (v: string) => void;
  activity: number;
  setActivity: (i: number) => void;
  children?: React.ReactNode;
}) {
  return (
    <div className="space-y-6">
      <Segmented
        label="Płeć"
        value={sex}
        onChange={setSex}
        options={[
          { value: "k" as Sex, label: "Kobieta" },
          { value: "m" as Sex, label: "Mężczyzna" },
        ]}
      />
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        <NumberField label="Wiek" value={age} onChange={setAge} unit="lat" placeholder="30" decimal={false} />
        <NumberField label="Waga" value={weight} onChange={setWeight} unit="kg" placeholder="65" />
        <NumberField label="Wzrost" value={height} onChange={setHeight} unit="cm" placeholder="170" />
      </div>
      <ChoiceList
        label="Aktywność fizyczna"
        value={activity}
        onChange={setActivity}
        options={ACTIVITY_LEVELS.map((lvl, i) => ({ value: i, ...splitLabel(lvl.label) }))}
      />
      {children}
    </div>
  );
}
