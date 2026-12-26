import type { Meta, StoryObj } from "@storybook/react-vite";
import { Activity } from "./Activity";
import { Stack } from "./Stack";
import { Text } from "./Text";

/**
 * O giro da espera que passa de 1 s. Com texto ao lado, sem `label`; sozinho,
 * com. Com menos movimento ligado no sistema, o anel só esmaece e volta.
 */
const meta = { title: "Átomos/Activity", component: Activity } satisfies Meta<typeof Activity>;

export default meta;
type Story = StoryObj<typeof meta>;

export const ComTexto: Story = {
  name: "Com texto ao lado",
  render: () => (
    <Stack direction="row" gap={8} align="center">
      <Activity />
      <Text>Gravando a receita…</Text>
    </Stack>
  ),
};

export const Sozinho: Story = { args: { size: "lg", label: "Gravando a receita" } };
