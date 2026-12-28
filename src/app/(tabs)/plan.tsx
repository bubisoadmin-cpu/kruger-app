import { TabScreen } from '@/components/tab-screen';

export default function PlanScreen() {
  return (
    <TabScreen
      scene="plan"
      figure="truck"
      title="Plan a drive"
      intro="Pick the animals you hope for. Get a calm loop that’s back before the gates close."
      features={[
        {
          icon: 'time-outline',
          title: 'Gate countdown',
          text: 'How long you have left to get back from where you are.',
        },
        {
          icon: 'options-outline',
          title: 'Your animals, your hours',
          text: 'Choose what you want to see and how long you have.',
        },
        {
          icon: 'git-branch-outline',
          title: 'The likeliest roads',
          text: 'A suggested loop, based on past sightings. Better odds, never a promise.',
        },
        {
          icon: 'speedometer-outline',
          title: 'Never in a rush',
          text: 'Times assume 50 km/h on tar and 40 km/h on gravel, or slower.',
        },
      ]}
    />
  );
}
