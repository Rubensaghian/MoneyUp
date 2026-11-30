import Container from '@mui/material/Container';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

export default function ComingSoon({ title, description }: { title: string; description: string }) {
  return (
    <Container component="main" maxWidth="lg" sx={{ my: { xs: 4, sm: 6 }, pb: 5 }}>
      <Stack spacing={3}>
        <Typography component="h1" variant="h4" sx={{ fontWeight: 600 }}>{title}</Typography>
        <Paper variant="outlined" sx={{ p: { xs: 3, sm: 5 }, textAlign: 'center' }}>
          <Typography variant="h6" sx={{ fontWeight: 600 }}>Coming soon</Typography>
          <Typography color="text.secondary">{description}</Typography>
        </Paper>
      </Stack>
    </Container>
  );
}
