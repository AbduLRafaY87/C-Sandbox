#include <stdio.h>

int total = 10;

void add(int n)
{
    int total = 0;
    total += n;
    printf("%d\n", total);
}

void addGlobal(int n)
{
    total += n;
}

int main()
{
    add(5);
    add(7);
    printf("%d\n", total);
    addGlobal(5);
    addGlobal(7);
    printf("%d\n", total);
    return 0;
}
