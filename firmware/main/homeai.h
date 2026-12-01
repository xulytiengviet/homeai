#pragma once
#include <stddef.h>
int home_model_valid(void);
int home_logits(const char *prompt,float out[27]);
/* Safe candidate decoder: no actuator access; candidates supplied by trusted rule layer. */
int home_generate(const char *prompt,const char *const *candidates,size_t count,char *out,size_t cap);
