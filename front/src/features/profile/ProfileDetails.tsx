import { useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { Autocomplete, Box, Button, Chip, FormHelperText, Paper, Stack, TextField, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material';
import LocalFireDepartmentOutlinedIcon from '@mui/icons-material/LocalFireDepartmentOutlined';
import RestaurantIcon from '@mui/icons-material/Restaurant';
import RestaurantMenuIcon from '@mui/icons-material/RestaurantMenu';
import { AppModal } from '../../components/common';
import { DIETS } from '../../constants/diets';
import { STOMACH_SIZES, stomachInfo } from '../../constants/stomach';
import type { StomachSize } from '../../constants/stomach';
import { useApp } from '../../context/AppContext';
import type { User } from '../../types';
import { normalizeDiets } from '../../utils/diets';
import { cleanText, isUpcoming, pluralize } from '../../utils/raclette';
import { StomachGauge } from './StomachGauge';

interface Props {
  user: User;
  editable: boolean;
  onSaved: () => void;
}

type Draft = Record<'name' | 'city' | 'brand' | 'pans', string> & { stomachSize: StomachSize | ''; diets: string[] };

/** Une information du profil : pastille d'icône, intitulé, valeur (ou « non renseigné » en grisé). */
function InfoTile({ icon, title, children, wide }: { icon: ReactNode; title: string; children: ReactNode; wide?: boolean }) {
  return (
    <Box
      component="section"
      aria-label={title}
      sx={{ display: 'flex', gap: 2, p: 2, borderRadius: 2, bgcolor: 'background.default', gridColumn: wide ? { sm: '1 / -1' } : undefined }}
    >
      <Box
        aria-hidden
        sx={{ width: 40, height: 40, flexShrink: 0, display: 'grid', placeItems: 'center', borderRadius: '50%', bgcolor: 'primary.main', color: 'secondary.main' }}
      >
        {icon}
      </Box>
      <Box sx={{ minWidth: 0 }}>
        <Typography variant="overline" color="text.secondary" sx={{ display: 'block', lineHeight: 1.6 }}>
          {title}
        </Typography>
        {children}
      </Box>
    </Box>
  );
}

const Empty = ({ children }: { children: ReactNode }) => (
  <Typography color="text.secondary" sx={{ fontStyle: 'italic' }}>
    {children}
  </Typography>
);

export function ProfileDetails({ user, editable, onSaved }: Props) {
  const { raclettes, updateProfile } = useApp();
  const [draft, setDraft] = useState<Draft | null>(null);
  const uses = raclettes.filter((r) => !isUpcoming(r.date) && r.appliances?.[user.id]).length;
  const { appliance } = user;

  const open = () =>
    setDraft({
      name: user.name,
      city: user.city,
      diets: user.diets ?? [],
      brand: appliance?.brand ?? '',
      pans: String(appliance?.pans ?? ''),
      stomachSize: user.stomachSize ?? '',
    });

  const field = (key: 'name' | 'city' | 'brand' | 'pans', label: string, type = 'text') => (
    <TextField
      label={label}
      type={type}
      value={draft?.[key] ?? ''}
      onChange={(e) => draft && setDraft({ ...draft, [key]: e.target.value })}
    />
  );

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!draft || !cleanText(draft.name)) return;
    const pans = Math.floor(Number(draft.pans));
    await updateProfile({
      name: cleanText(draft.name),
      city: cleanText(draft.city),
      diets: normalizeDiets(draft.diets),
      stomachSize: draft.stomachSize || undefined,
      appliance: pans > 0 ? { brand: cleanText(draft.brand), pans } : undefined,
    });
    setDraft(null);
    onSaved();
  };

  return (
    <Paper sx={{ p: { xs: 2.5, sm: 3 }, mt: 3 }}>
      <Stack direction="row" justifyContent="space-between" alignItems="center" flexWrap="wrap" useFlexGap spacing={2} sx={{ mb: 2 }}>
        <Typography variant="h2" component="h2">
          À table
        </Typography>
        {editable && (
          <Button variant="outlined" onClick={open}>
            Modifier mon profil
          </Button>
        )}
      </Stack>

      <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' } }}>
        <InfoTile icon={<RestaurantIcon fontSize="small" />} title="Taille d'estomac">
          <Box sx={{ mt: 0.5 }}>
            <StomachGauge size={user.stomachSize} />
          </Box>
        </InfoTile>
        <InfoTile icon={<RestaurantMenuIcon fontSize="small" />} title="Préférences / Contraintes alimentaires">
          {user.diets?.length ? (
            <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap sx={{ mt: 0.5 }}>
              {user.diets.map((diet) => (
                <Chip key={diet} size="small" label={diet} />
              ))}
            </Stack>
          ) : (
            <Empty>Aucune renseignée</Empty>
          )}
        </InfoTile>
        <InfoTile wide icon={<LocalFireDepartmentOutlinedIcon fontSize="small" />} title="Appareil">
          {appliance ? (
            <>
              <Typography>
                {appliance.brand || 'Marque non précisée'} – {pluralize(appliance.pans, 'poêlon')}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {pluralize(uses, 'raclette faite', 'raclettes faites')} avec
              </Typography>
            </>
          ) : (
            <Empty>Aucun</Empty>
          )}
        </InfoTile>
      </Box>

      <AppModal open={!!draft} title="Modifier mon profil" submitLabel="Enregistrer" onClose={() => setDraft(null)} onSubmit={handleSubmit}>
        <Stack spacing={2} sx={{ pt: 1 }}>
          {field('name', 'Nom')}
          {field('city', 'Ville')}
          <Autocomplete
            multiple
            freeSolo
            filterSelectedOptions
            options={DIETS.map((d) => d.label)}
            value={draft?.diets ?? []}
            onChange={(_, value) => draft && setDraft({ ...draft, diets: normalizeDiets(value) })}
            renderTags={(value, getTagProps) =>
              value.map((diet, index) => {
                const { key, ...tagProps } = getTagProps({ index });
                return <Chip key={key} size="small" label={diet} {...tagProps} />;
              })
            }
            renderInput={(params) => (
              <TextField
                {...params}
                label="Préférences / Contraintes alimentaires"
                helperText="Choisissez dans la liste, ou tapez un régime ou une allergie puis Entrée."
              />
            )}
          />
          <Box>
            <Typography id="stomach-label" variant="subtitle2" sx={{ mb: 1 }}>
              Taille d'estomac
            </Typography>
            <ToggleButtonGroup
              exclusive
              fullWidth
              color="primary"
              aria-labelledby="stomach-label"
              value={draft?.stomachSize || null}
              onChange={(_, value: StomachSize | null) => draft && setDraft({ ...draft, stomachSize: value ?? '' })}
            >
              {STOMACH_SIZES.map((s) => (
                <ToggleButton key={s.value} value={s.value} aria-label={`${s.value}, ${s.label}`} sx={{ fontWeight: 700 }}>
                  {s.value}
                </ToggleButton>
              ))}
            </ToggleButtonGroup>
            <FormHelperText>
              {draft?.stomachSize
                ? `${stomachInfo(draft.stomachSize).label} : ${stomachInfo(draft.stomachSize).description}`
                : 'Combien mangez-vous à la raclette ? Cliquez à nouveau sur la taille choisie pour la retirer.'}
            </FormHelperText>
          </Box>
          {field('brand', 'Marque de l’appareil')}
          {field('pans', 'Nombre de poêlons', 'number')}
        </Stack>
      </AppModal>
    </Paper>
  );
}
