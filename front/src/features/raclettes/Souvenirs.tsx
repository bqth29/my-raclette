import { useState } from 'react';
import type { ChangeEvent } from 'react';
import { Box, Button, Paper, Rating, Stack, TextField, Typography } from '@mui/material';
import { useApp } from '../../context/AppContext';
import type { Raclette } from '../../types';
import { isUpcoming, participantIds, totalSlices } from '../../utils/raclette';
import { formatNumber } from '../../utils/stats';

// Estimations : tranche de 25 g, pomme de terre de 100 g, coureur de 70 kg.
const KCAL_PER_SLICE = 85;
const KCAL_PER_POTATO = 80;
const KCAL_PER_KM = 70;

const CRITERIA = [
  { key: 'cheese', label: 'Fromage' },
  { key: 'mood', label: 'Ambiance' },
] as const;

/** Réduit la photo (1200 px maximum) pour ne pas garder un fichier énorme. */
async function shrink(file: File) {
  const image = await createImageBitmap(file);
  const scale = Math.min(1, 1200 / Math.max(image.width, image.height));
  const canvas = document.createElement('canvas');
  canvas.width = image.width * scale;
  canvas.height = image.height * scale;
  canvas.getContext('2d')!.drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', 0.8);
}

export function Souvenirs({ raclette }: { raclette: Raclette }) {
  const { currentUser, getUser, updateRaclette } = useApp();
  const [text, setText] = useState('');
  const [photoError, setPhotoError] = useState(false);
  const isParticipant = participantIds(raclette).includes(currentUser.id);
  const upcoming = isUpcoming(raclette.date);
  const ratings = raclette.ratings ?? {};
  const comments = raclette.comments ?? [];

  const km = (ids: string[]) =>
    formatNumber(
      ids.reduce((sum, id) => {
        const c = raclette.consumptions[id];
        return sum + totalSlices(c) * KCAL_PER_SLICE + (c?.potatoes ?? 0) * KCAL_PER_POTATO;
      }, 0) / KCAL_PER_KM,
    );

  const rate = (key: 'cheese' | 'mood', value: number | null) =>
    updateRaclette(raclette.id, {
      ratings: { ...ratings, [currentUser.id]: { ...ratings[currentUser.id], [key]: value ?? undefined } },
    });

  const handlePhoto = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setPhotoError(false);
    try {
      await updateRaclette(raclette.id, { photo: await shrink(file) });
    } catch {
      setPhotoError(true);
    }
  };

  const addComment = async () => {
    const comment = { id: `m${Date.now()}`, authorId: currentUser.id, text: text.trim() };
    setText('');
    await updateRaclette(raclette.id, { comments: [...comments, comment] });
  };

  return (
    <Stack spacing={3} sx={{ mt: { xs: 4, md: 5 } }}>
      {!upcoming && (
        <Paper sx={{ p: { xs: 2, sm: 3 } }}>
          <Typography variant="h2" component="h2" gutterBottom>
            Pour éliminer
          </Typography>
          {isParticipant && <Typography>Vous : {km([currentUser.id])} km à courir.</Typography>}
          <Typography>Toute la tablée : {km(Object.keys(raclette.consumptions))} km.</Typography>
          <Typography variant="body2" color="text.secondary">
            Estimation pour le fromage et les pommes de terre, avec un coureur de 70 kg.
          </Typography>
        </Paper>
      )}

      {!upcoming && (
        <Paper sx={{ p: { xs: 2, sm: 3 } }}>
          <Typography variant="h2" component="h2" gutterBottom>
            Les notes
          </Typography>
          {CRITERIA.map(({ key, label }) => {
            const values = Object.values(ratings).flatMap((r) => r[key] ?? []);
            const average = values.reduce((a, b) => a + b, 0) / values.length;
            return (
              <Box key={key} sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 2, mb: 1 }}>
                <Typography sx={{ width: { sm: 90 } }}>{label}</Typography>
                {isParticipant && (
                  <Rating name={key} value={ratings[currentUser.id]?.[key] ?? null} onChange={(_, v) => rate(key, v)} />
                )}
                <Typography color="text.secondary">
                  {values.length ? `Moyenne : ${formatNumber(average)}/5 (${values.length})` : 'Pas encore de note'}
                </Typography>
              </Box>
            );
          })}
        </Paper>
      )}

      <Paper sx={{ p: { xs: 2, sm: 3 } }}>
        <Typography variant="h2" component="h2" gutterBottom>
          Souvenirs
        </Typography>
        {raclette.photo && (
          <Box component="img" src={raclette.photo} alt="Photo de groupe" sx={{ display: 'block', maxWidth: '100%', height: 'auto', maxHeight: 420, objectFit: 'contain', borderRadius: 1, mb: 2 }} />
        )}
        {isParticipant && (
          <Button component="label" variant="outlined">
            {raclette.photo ? 'Changer la photo' : 'Ajouter une photo de groupe'}
            <input type="file" accept="image/*" hidden onChange={handlePhoto} />
          </Button>
        )}
        {photoError && <Typography color="error">Image illisible, essayez un fichier JPEG ou PNG.</Typography>}

        {comments.map((c) => (
          <Typography key={c.id} sx={{ mt: 2, overflowWrap: 'anywhere' }}>
            <strong>{getUser(c.authorId)?.name}</strong> : {c.text}
          </Typography>
        ))}
        {isParticipant && (
          <Box sx={{ display: 'flex', gap: 1, mt: 2 }}>
            <TextField size="small" fullWidth label="Votre commentaire" value={text} onChange={(e) => setText(e.target.value)} />
            <Button variant="contained" disabled={!text.trim()} onClick={addComment}>
              Publier
            </Button>
          </Box>
        )}
      </Paper>
    </Stack>
  );
}
