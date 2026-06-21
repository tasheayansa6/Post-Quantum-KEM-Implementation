#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <oqs/oqs.h>

void xor_encrypt_decrypt(uint8_t *out, const uint8_t *in, const uint8_t *key, size_t len)
{
    for (size_t i = 0; i < len; i++)
    {
        out[i] = in[i] ^ key[i % OQS_KEM_kyber_512_length_shared_secret];
    }
}

int main()
{
    OQS_KEM *kem = OQS_KEM_new("Kyber512");

    if (kem == NULL)
    {
        fprintf(stderr, "Kyber512 not supported!\n");
        return 1;
    }

    uint8_t *public_key = malloc(kem->length_public_key);
    uint8_t *secret_key = malloc(kem->length_secret_key);
    uint8_t *ciphertext = malloc(kem->length_ciphertext);
    uint8_t *shared_secret_enc = malloc(kem->length_shared_secret);
    uint8_t *shared_secret_dec = malloc(kem->length_shared_secret);

    if (!public_key || !secret_key || !ciphertext || !shared_secret_enc || !shared_secret_dec) {
        fprintf(stderr, "Memory allocation failed\n");
        OQS_KEM_free(kem);
        return 1;
    }

    if (OQS_KEM_keypair(kem, public_key, secret_key) != OQS_SUCCESS ||
        OQS_KEM_encaps(kem, ciphertext, shared_secret_enc, public_key) != OQS_SUCCESS ||
        OQS_KEM_decaps(kem, shared_secret_dec, ciphertext, secret_key) != OQS_SUCCESS) {
        fprintf(stderr, "KEM operation failed\n");
        OQS_KEM_free(kem);
        free(public_key); free(secret_key); free(ciphertext);
        free(shared_secret_enc); free(shared_secret_dec);
        return 1;
    }

    // Compare shared secrets
    if (memcmp(shared_secret_enc, shared_secret_dec, kem->length_shared_secret) == 0)
    {
        printf("Shared secrets match ✅\n");
    }
    else
    {
        printf("Shared secrets mismatch ❌\n");
    }

    // Message to encrypt
    const char *message = "HELLO";
    size_t msg_len = strlen(message);
    uint8_t encrypted[32] = {0};
    uint8_t decrypted[32] = {0};

    xor_encrypt_decrypt(encrypted, (const uint8_t *)message, shared_secret_enc, msg_len);
    xor_encrypt_decrypt(decrypted, encrypted, shared_secret_dec, msg_len);

    printf("Original : %s\n", message);
    printf("Encrypted: ");
    for (size_t i = 0; i < msg_len; i++)
        printf("%02X ", encrypted[i]);
    printf("\n");

    printf("Decrypted: %s\n", decrypted);

    // Cleanup
    OQS_KEM_free(kem);
    free(public_key);
    free(secret_key);
    free(ciphertext);
    free(shared_secret_enc);
    free(shared_secret_dec);

    return 0;
}
