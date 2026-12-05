import { Radio, useAppearance } from '@fluxui-dev/react';
import SettingsLayout from '../../layouts/SettingsLayout';
export default function Appearance() {
    const { appearance, setAppearance } = useAppearance();
    return (
        <SettingsLayout title="Appearance" description="Choose light, dark, or system appearance.">
            <Radio.Group
                variant="segmented"
                value={appearance}
                onValueChange={(v) => setAppearance(v as 'light' | 'dark' | 'system')}
            >
                <Radio value="light">Light</Radio>
                <Radio value="dark">Dark</Radio>
                <Radio value="system">System</Radio>
            </Radio.Group>
        </SettingsLayout>
    );
}
