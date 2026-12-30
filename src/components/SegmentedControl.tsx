import { Pressable, Text, View } from 'react-native';

type SegmentedControlProps<T extends string> = {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
};

/** Choix entre deux ou trois vues d'un même écran. */
export default function SegmentedControl<T extends string>({ options, value, onChange }: SegmentedControlProps<T>) {
  return (
    <View className="flex-row rounded-xl bg-base-300 p-1">
      {options.map((option) => {
        const isSelected = option.value === value;
        return (
          <Pressable
            key={option.value}
            className={`flex-1 items-center rounded-lg py-2 ${isSelected ? 'bg-primary' : ''}`}
            onPress={() => onChange(option.value)}
            accessibilityRole="button"
            accessibilityState={{ selected: isSelected }}
          >
            <Text className={`font-bold ${isSelected ? 'text-primary-content' : 'text-base-content/60'}`}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
